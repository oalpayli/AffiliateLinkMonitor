import { inngest } from "./client";
import { prisma } from "@/lib/db";
import { performFullScan } from "@/lib/scraper/service";
import { sendAlertEmail } from "@/lib/email";
import { AnalyticsEvent } from "@/lib/analytics/events";
import { captureServerEvent } from "@/lib/analytics/server";

// 1. The Cron Trigger (Runs every hour)
export const cronTrigger = inngest.createFunction(
    { id: "monitor-cron-trigger" },
    { cron: "0 * * * *" }, // Run hourly at minute 0
    async ({ step }) => {

        // Step A: Find monitors due for a check
        const monitorsToCheck = await step.run("fetch-monitors", async () => {
            const now = new Date();
            // Only fetch active monitors due for a check
            return await prisma.monitor.findMany({
                where: {
                    nextRun: { lte: now },
                    isActive: true
                },
                select: { id: true, url: true, alertEmail: true, frequency: true }
            });
        });

        if (monitorsToCheck.length === 0) {
            return { message: "No monitors due for check" };
        }

        // Step B: Fan-out! Trigger a separate job for each monitor
        // This allows them to run in parallel and retry independently
        const events = monitorsToCheck.map((monitor) => ({
            name: "monitor/check",
            data: {
                monitorId: monitor.id,
                url: monitor.url,
                alertEmail: monitor.alertEmail,
                frequency: monitor.frequency
            },
        }));

        await step.sendEvent("fan-out-checks", events);

        return { triggered: monitorsToCheck.length };
    }
);

// 2. The Worker (Runs for each monitor)
export const checkMonitor = inngest.createFunction(
    { id: "check-single-monitor" },
    { event: "monitor/check" },
    async ({ event, step }) => {
        const { monitorId, url, alertEmail, frequency } = event.data;

        const result = await step.run("perform-scan", async () => {
            // Re-use our existing logic!
            return await performFullScan(url, { monitorId });
        });

        // Handle Alerts
        const brokenLinks = result.links.filter((l: any) => l.status === 'broken');
        const oosLinks = result.links.filter((l: any) => l.stockStatus === 'out_of_stock');

        if (brokenLinks.length > 0 || oosLinks.length > 0) {
            await step.run("send-alert", async () => {
                if (alertEmail) {
                    await sendAlertEmail(alertEmail, {
                        monitorUrl: url,
                        scanId: result.id,
                        brokenLinks: brokenLinks.map(l => ({
                            href: l.href,
                            statusCode: l.statusCode || 0
                        })),
                        oosLinks: oosLinks.map(l => ({
                            href: l.href,
                            statusCode: l.statusCode || 0
                        }))
                    });
                }
            });
        }

        // Analytics. A Pro user can run 60 monitors hourly (~43k checks/month), so a
        // per-check event would exhaust PostHog's free 1M/month quota with ~20 users.
        // Only state changes are sent: a monitor's first check, and checks that found
        // more problems than the previous one.
        await step.run("analytics", async () => {
            try {
                const monitor = await prisma.monitor.findUnique({
                    where: { id: monitorId },
                    select: { userId: true },
                });
                if (!monitor) return;

                // Count scans, not lastRun: production has a weekly monitor with 29 scans
                // and lastRun still null, which would re-fire "first check" every week.
                const isFirstCheck = (await prisma.scan.count({ where: { monitorId } })) <= 1;
                const issues = brokenLinks.length + oosLinks.length;
                const summary = {
                    monitor_id: monitorId,
                    frequency,
                    links_total: result.links.length,
                    broken_links: brokenLinks.length,
                    out_of_stock: oosLinks.length,
                };

                if (isFirstCheck) {
                    await captureServerEvent({
                        distinctId: monitor.userId,
                        event: AnalyticsEvent.MonitorFirstCheckCompleted,
                        properties: summary,
                    });
                }

                if (issues > 0) {
                    const previousScan = await prisma.scan.findFirst({
                        where: { monitorId, id: { not: result.id } },
                        orderBy: { createdAt: "desc" },
                        select: { id: true },
                    });
                    const previousIssues = previousScan
                        ? await prisma.link.count({
                            where: {
                                scanId: previousScan.id,
                                OR: [{ status: "broken" }, { stockStatus: "out_of_stock" }],
                            },
                        })
                        : 0;

                    if (issues > previousIssues) {
                        await captureServerEvent({
                            distinctId: monitor.userId,
                            event: AnalyticsEvent.MonitorIssueDetected,
                            properties: {
                                ...summary,
                                new_issues: issues - previousIssues,
                                is_first_check: isFirstCheck,
                                alert_email_sent: !!alertEmail,
                            },
                        });
                    }
                }
            } catch (error) {
                // Analytics must never fail or retry a monitor check
                console.error("[analytics] monitor check tracking failed", error);
            }
        });

        // Schedule next run
        await step.run("update-schedule", async () => {
            const nextRun = new Date();
            if (frequency === 'hourly') nextRun.setHours(nextRun.getHours() + 1);
            if (frequency === 'daily') nextRun.setDate(nextRun.getDate() + 1);
            if (frequency === 'weekly') nextRun.setDate(nextRun.getDate() + 7);

            await prisma.monitor.update({
                where: { id: monitorId },
                data: { lastRun: new Date(), nextRun }
            });
        });

        return { status: "success", linksFound: result.links.length };
    }
);

// 3. Upgrade Follow-Up Email (48 hours after limit reached)
export const upgradeFollowUp = inngest.createFunction(
    { id: "upgrade-follow-up-email" },
    { event: "upgrade/follow-up" },
    async ({ event, step }) => {
        const { userId, email } = event.data;

        // Wait 48 hours before sending
        await step.sleep("wait-48h", "48h");

        // Check if user is still on free plan (they may have upgraded)
        const stillFree = await step.run("check-subscription", async () => {
            const subscription = await prisma.userSubscription.findFirst({
                where: {
                    userId,
                    dodoStatus: { in: ['active', 'trialing'] }
                }
            });
            return !subscription;
        });

        if (!stillFree) {
            return { status: "skipped", reason: "user already upgraded" };
        }

        // Send the follow-up email
        await step.run("send-follow-up", async () => {
            const { sendUpgradeFollowUpEmail } = await import("@/lib/email");
            await sendUpgradeFollowUpEmail(email);
        });

        return { status: "sent", email };
    }
);

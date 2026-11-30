import { expect, test } from "@playwright/test";

test("the dashboard loads hazard reports without console WebSocket failures", async ({ page }) => {
    const errors = [];
    page.on("console", (message) => {
        if (message.type() === "error")
            errors.push(message.text());
    });

    await page.route("https://*.tile.openstreetmap.org/**", (route) => route.fulfill({
        status: 200,
        contentType: "image/png",
        body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"),
    }));
    await page.route("**/api/auth/session", (route) => route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ user: null }),
    }));
    await page.route("**/api/hazards", (route) => route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
            hazards: [
                {
                    id: "e2e-hazard-1",
                    type: "road-accident",
                    severity: "medium",
                    lat: 28.614,
                    lng: 77.209,
                    locationDescription: "Connaught Place",
                    reports: 1,
                    upvotes: 2,
                    downvotes: 0,
                    createdAt: new Date().toISOString(),
                },
            ],
        }),
    }));

    await page.goto("/dashboard");

    await expect(page.locator("article").getByText("road accident", { exact: false })).toBeVisible();
    await expect(page.getByText(/trust 2/)).toBeVisible();
    expect(errors).toEqual([]);
});

/**
 * House settings for Macmillan's Meta ads, taken from a manual Sales-campaign setup in Ads Manager.
 * Change them here. Anything that names a specific account, page or pixel does NOT belong in this file.
 */
export const PREFERENCES = {
  /** Where ads may run. Never add "audience_network". Always sent explicitly so Meta can't add placements. */
  publisherPlatforms: ["facebook", "instagram", "threads"],
  /** Used when an audience description gives no ages. */
  defaultAgeMin: 18,
  defaultAgeMax: 60,
  /** Sales (orders) campaigns. */
  sales: {
    objective: "OUTCOME_SALES",
    optimizationGoal: "VALUE",
    callToAction: "ORDER_NOW",
    attributionSpec: [
      { event_type: "CLICK_THROUGH", window_days: 7 },
      { event_type: "VIEW_THROUGH", window_days: 1 },
    ],
  },
  /** How clicks are tagged. Meta fills in the {{…}} parts for each ad. */
  urlTags: "utm_source=Meta&utm_medium={{placement}}&utm_campaign={{adset.id}}&utm_content={{ad.id}}",
  /** Meta's automatic changes to our ads, all switched off. (Meta no longer accepts the single "standard enhancements" switch.) */
  creativeFeaturesOptOut: [
    "image_touchups", "text_optimizations", "image_templates", "image_animation", "add_text_overlay", "audio",
    "product_tags", "product_extensions", "show_summary", "show_destination_blurbs", "reveal_details_over_time",
  ],
} as const;

/** The creative setting that opts out of each automatic enhancement. */
export function creativeOptOuts(): Record<string, unknown> {
  return {
    creative_features_spec: Object.fromEntries(PREFERENCES.creativeFeaturesOptOut.map((k) => [k, { enroll_status: "OPT_OUT" }])),
  };
}

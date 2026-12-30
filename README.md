WPU SEO
=======

[![JS workflow](https://github.com/WordPressUtilities/wpuseo/actions/workflows/js.yml/badge.svg 'JS workflow')](https://github.com/WordPressUtilities/wpuseo/actions) [![PHP workflow](https://github.com/WordPressUtilities/wpuseo/actions/workflows/php.yml/badge.svg 'PHP workflow')](https://github.com/WordPressUtilities/wpuseo/actions)

Enhance SEO : Clean title, nice metas.

## Link suggestions (AI)

When an AI provider is configured (WordPress 7.0+), a "Suggest links (AI)" button is added next to the link button of the classic editor and of every ACF toolbar, custom ones included. Teeny editors are not supported. It sends the text, or the selected part of it, with the list of published contents in the same language, and lets the editor choose which links to insert.

Filters :

- `wpuseo__link_suggestions__include_front_page` : `true` to suggest the front page (default `false`).
- `wpuseo__link_suggestions__query` : `get_posts()` arguments of the candidate contents.
- `wpuseo__link_suggestions__candidates` : candidate list, to add taxonomy terms or archives (keys : `title`, `type`, `url`, `description`).
- `wpuseo__link_suggestions__prompt` : system instruction sent to the AI.
- `wpuseo__link_suggestions__max_length` : maximum text length in characters (default `8000`).

## Changelog

### 3.0.0

Breaking changes :

- Removed the cookie notice, the Google Analytics (GA3 / GA4) and Facebook Pixel codes, the WooCommerce "Purchase" event and the custom JS tracking code. Use a dedicated consent / tracking plugin instead.
- Their settings are no longer used. While one of them is still filled, an admin notice lists the stored values and offers to delete them.
- Removed filters : `wpuseo__cookie_notice_tracking_feature_flag`, `wpuseo_ajaxready_hook`, `wpuseo_wputh_custom_tracking_code`, `wpuseo_analytics_track_user_id`, `wpuseo__display_custom_tracking`, `wpuseo__display_google_analytics_code`, `wpuseo__display_google_analytics_code__before`, `wpuseo__display_google_analytics_code__after`, `wpuseo__display_facebook_pixel_code`, `wpuseo__display_facebook_pixel_code__before`, `wpuseo__display_facebook_pixel_code__after`, `wpuseo__display_cookie_notice__add_wrapper`, `wpuseo__display_cookie_notice__wrapper_extra_classname`, `wpuseo__display_cookie_notice__cookie_content`.
- Removed JS events : `wpuseo-cookie-notice-accepted`, `wpuseo-cookie-notice-not-needed`.
- Settings moved from WPU Options to a "SEO > Settings" page (WPU Base Settings). Option names are unchanged, so no data migration and `get_option()` calls keep working. WPU Options is no longer required.
- Fields added to the former WPU Options "wpu_seo_*" boxes through `wpu_options_fields` are not displayed anymore : use the new `wpuseo__settings` and `wpuseo__settings_sections` filters.
- New `wpuseo__capability` filter (default `edit_others_posts`) for the SEO admin pages, settings included. The archive metas box on post type lists now uses it as the default value of `wpuseo_archive_metas_capability` (was `manage_options`).
- New "SEO" admin menu : per post type statistics (published contents, SEO title / description fill rate, pillar pages, orphan pillar search), with a language filter (WPML / Polylang).
- New "Incomplete SEO" view on post type lists : published contents missing the SEO title or description.

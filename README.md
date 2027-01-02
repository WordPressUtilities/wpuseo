WPU SEO
=======

[![JS workflow](https://github.com/WordPressUtilities/wpuseo/actions/workflows/js.yml/badge.svg 'JS workflow')](https://github.com/WordPressUtilities/wpuseo/actions) [![PHP workflow](https://github.com/WordPressUtilities/wpuseo/actions/workflows/php.yml/badge.svg 'PHP workflow')](https://github.com/WordPressUtilities/wpuseo/actions)

Enhance SEO : Clean title, nice metas.

## SEO title and description suggestions (AI)

When an AI provider is configured (WordPress 7.0+), a "Suggest with AI" button under the SEO title and description fields opens a modal with several proposals, one per approach. Nothing changes until the editor picks one.

Filters :

- `wpuseo__ai_variants` : approaches of the proposals, per field (`$field_id`, `$post_id`). Array of `label` (shown in the modal) and `instruction` (sent to the AI). The number of proposals is the number of approaches.
- `wpuseo__ai_prompt` : final system instruction sent to the AI. The answer must stay a JSON object `{"variants": ["…"]}`, in the order of the approaches.
- `wpuseo__ai_content` : content sent to the AI (default : `post_content`).

## Image alt text suggestions (AI)

When an AI provider is configured (WordPress 7.0+), a "Suggest with AI" button under the alt text field of the media modal and of the attachment edit screen proposes several alt texts in the same modal. JPEG, PNG, WebP and GIF files stored on the server only. The image is sent with the site name, tagline, home page description, and the attachment title, file name, caption and parent page, in the language of the attachment.

The alt text is copied into the HTML when an image is inserted in a content : a new alt text only applies to images displayed by ID (`wp_get_attachment_image()`, featured images, ACF image fields), not to images already inserted.

- `wpuseo__ai_variants` and `wpuseo__ai_prompt` : same filters, with `$field_id = 'attachment_alt'` and the attachment ID.
- `wpuseo__ai_alt_image_size` : image size sent to the AI (default `large`, the original file when the size does not exist).

## Link suggestions (AI)

When an AI provider is configured (WordPress 7.0+), a "Suggest links (AI)" button is added next to the link button of the classic editor and of every ACF toolbar, custom ones included. Teeny editors are not supported. It sends the text, or the selected part of it, with the list of published contents in the same language, and lets the editor choose which links to insert.

Filters :

- `wpuseo__link_suggestions__include_front_page` : `true` to suggest the front page (default `false`).
- `wpuseo__link_suggestions__query` : `get_posts()` arguments of the candidate contents.
- `wpuseo__link_suggestions__candidates` : candidate list, to add taxonomy terms or archives (keys : `title`, `type`, `url`, `description`).
- `wpuseo__link_suggestions__prompt` : system instruction sent to the AI.
- `wpuseo__link_suggestions__max_length` : maximum text length in characters (default `8000`).

## AI capability

- `wpuseo__ai_capability` : capability required for every AI feature (default `edit_posts`), on top of the right to edit the content. The active value is displayed on the SEO page when an AI provider is configured.

```php
add_filter('wpuseo__ai_capability', function () {
    return 'manage_options';
});
```

## Block AI training bots

The "Block AI training bots" setting (disabled by default) adds a `Disallow: /` group per bot at the end of `robots.txt` : GPTBot, ClaudeBot, Google-Extended, CCBot, Applebot-Extended, meta-externalagent. Search bots are not affected. A bot which already has its own `User-agent` line is skipped. Nothing is added on a non public site, and a physical `robots.txt` file is served instead.

- `wpuseo__robots_ai_bots` : list of blocked bots.

## Changelog

### 3.3.0

- New `wpuseo__ai_capability` filter : capability required for the AI features. The default is `edit_posts` : a custom role which can edit pages or a custom post type without `edit_posts` loses access to the AI features, use the filter to restore it.
- New setting to block AI training bots in `robots.txt` (disabled by default). New `wpuseo__robots_ai_bots` filter.

### 3.2.0

- AI alt text suggestions for images, in the media modal and on the attachment edit screen. New `wpuseo__ai_alt_image_size` filter.

### 3.1.0

- AI generation of the SEO title and description now proposes several variants in a modal instead of filling the field. New `wpuseo__ai_variants` filter.
- `wpuseo__ai_prompt` now receives the multi-variant instruction : a custom prompt must ask for the JSON answer `{"variants": ["…"]}`.
- Length counter under the SEO title (60) and description (155) fields.
- New "Pillar pages" view on post type lists.
- SEO statistics, pillar pages : table with missing SEO title / description, "hidden from search engines" warning, last modification date with a "to refresh" warning (new `wpuseo__pillar_refresh_months` filter, default `12`).
- The orphan pillar search now counts the incoming internal links of each pillar, in `post_content` and in public post metas (ACF fields).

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

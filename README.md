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

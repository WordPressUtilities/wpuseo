/* ----------------------------------------------------------
  WPU SEO edit screen : length counters, AI suggestions
  Media : AI alt text suggestions
---------------------------------------------------------- */

(function() {
    'use strict';

    /* Length counters : only rely on the field name, so they survive a change of the metas library */
    Object.keys(typeof wpuseo_post !== 'undefined' ? wpuseo_post.limits : {}).forEach(function(field_id) {
        var limit = wpuseo_post.limits[field_id];
        document.querySelectorAll('input[name$="' + field_id + '"], textarea[name$="' + field_id + '"]').forEach(function($field) {
            var $counter = document.createElement('span');
            $counter.className = 'description';
            $counter.style.display = 'block';

            function update() {
                var length = $field.value.length;
                $counter.textContent = length + ' / ' + limit;
                $counter.style.color = length > limit ? '#b26200' : '';
            }
            $field.insertAdjacentElement('afterend', $counter);
            $field.addEventListener('input', update);
            update();
        });
    });

    var $dialog = null,
        $field = null,
        request_id = 0;

    function el(tag, attrs, text) {
        var $el = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function(key) {
            $el.setAttribute(key, attrs[key]);
        });
        if (text) {
            $el.textContent = text;
        }
        return $el;
    }

    function get_dialog() {
        if ($dialog) {
            return $dialog;
        }
        $dialog = el('dialog', {
            'class': 'wpuseo-ai',
            'aria-labelledby': 'wpuseo-ai-title',
            'style': 'width:600px;max-width:90vw;max-height:80vh;padding:16px 20px;'
        });
        $dialog.appendChild(el('h2', {
            'id': 'wpuseo-ai-title',
            'style': 'margin-top:0'
        }, wpuseo_ai.txt_title));
        $dialog.appendChild(el('div', {
            'class': 'wpuseo-ai__content'
        }));
        var $footer = el('p', {
                'style': 'text-align:right;margin-bottom:0'
            }),
            $cancel = el('button', {
                'type': 'button',
                'class': 'button wpuseo-ai__cancel'
            }),
            $use = el('button', {
                'type': 'button',
                'class': 'button button-primary wpuseo-ai__use',
                'style': 'margin-left:8px'
            }, wpuseo_ai.txt_use);
        $cancel.addEventListener('click', function() {
            $dialog.close();
        });
        $use.addEventListener('click', use_variant);
        $footer.appendChild($cancel);
        $footer.appendChild($use);
        $dialog.appendChild($footer);
        document.body.appendChild($dialog);
        return $dialog;
    }

    function set_content(nodes, can_use) {
        var $content = get_dialog().querySelector('.wpuseo-ai__content');
        $content.textContent = '';
        nodes.forEach(function($node) {
            $content.appendChild($node);
        });
        /* WP admin .button sets display, which overrides the hidden attribute */
        $dialog.querySelector('.wpuseo-ai__use').style.display = can_use ? '' : 'none';
        $dialog.querySelector('.wpuseo-ai__cancel').textContent = can_use ? wpuseo_ai.txt_cancel : wpuseo_ai.txt_close;
    }

    function get_choice(value, text, detail, checked) {
        var $label = el('label', {
                'style': 'display:flex;gap:8px;align-items:flex-start;margin:0 0 12px'
            }),
            $input = el('input', {
                'type': 'radio',
                'name': 'wpuseo_ai_variant',
                'value': value,
                'style': 'margin-top:3px'
            }),
            $text = el('span');
        $input.checked = checked;
        $text.appendChild(el('strong', {
            'style': 'display:block'
        }, text));
        $text.appendChild(el('span', {
            'class': 'description'
        }, detail));
        $label.appendChild($input);
        $label.appendChild($text);
        return $label;
    }

    function chars(text) {
        return wpuseo_ai.txt_chars.replace('%d', text.length);
    }

    function show_variants(variants) {
        var current = $field.value.trim(),
            $list = el('div', {
                'role': 'radiogroup',
                'aria-labelledby': 'wpuseo-ai-title'
            });
        /* Empty value = keep the current one. An empty field falls back to a value generated on display */
        if (current) {
            $list.appendChild(get_choice('', current, wpuseo_ai.txt_keep + ' · ' + chars(current), true));
        } else if ($field.dataset.wpuseoAiAlt) {
            $list.appendChild(get_choice('', wpuseo_ai.txt_keep, wpuseo_ai.txt_empty, true));
        } else {
            $list.appendChild(get_choice('', wpuseo_ai.txt_default, wpuseo_ai.txt_default_detail, true));
        }
        variants.forEach(function(variant) {
            $list.appendChild(get_choice(variant.text, variant.text, variant.label + ' · ' + chars(variant.text), false));
        });
        set_content([$list], true);
    }

    function use_variant() {
        var $checked = $dialog.querySelector('input[name="wpuseo_ai_variant"]:checked');
        if ($checked && $checked.value) {
            $field.value = $checked.value;
            $field.dispatchEvent(new Event('input', {
                bubbles: true
            }));
            $field.dispatchEvent(new Event('change', {
                bubbles: true
            }));
        }
        $dialog.close();
    }

    document.addEventListener('click', function(e) {
        var $button = e.target.closest('[data-wpuseo-ai]');
        if (!$button || typeof wpuseo_ai === 'undefined') {
            return;
        }

        var field_id = $button.dataset.wpuseoAi,
            post_id = $button.dataset.wpuseoPostId || wpuseo_ai.post_id;
        /* Alt : core reuses the textarea id in every media frame, hidden ones included */
        $field = $button.wpuseo_field ||
            $button.closest('td').querySelector('input[name$="' + field_id + '"], textarea[name$="' + field_id + '"]');
        if (!$field) {
            return;
        }

        /* The modal is shared : ignore a response that is not the latest one */
        var id = ++request_id,
            data = new FormData();
        data.append('action', 'wpuseo_ai_generate');
        data.append('nonce', $button.dataset.wpuseoPostId ? wpuseo_ai.alt_nonce : wpuseo_ai.nonce);
        data.append('post_id', post_id);
        data.append('field', field_id);

        set_content([el('p', {
            'role': 'status'
        }, wpuseo_ai.txt_loading)], false);
        $dialog.querySelector('.wpuseo-ai__cancel').textContent = wpuseo_ai.txt_cancel;
        $dialog.showModal();

        fetch(wpuseo_ai.ajax_url, {
            method: 'POST',
            credentials: 'same-origin',
            body: data
        }).then(function(response) {
            return response.json();
        }).then(function(response) {
            if (id !== request_id) {
                return;
            }
            if (!response.success || !response.data.variants.length) {
                throw new Error('wpuseo_ai');
            }
            show_variants(response.data.variants);
        }).catch(function() {
            if (id !== request_id) {
                return;
            }
            set_content([el('p', {
                'role': 'alert'
            }, wpuseo_ai.txt_error)], false);
        });
    });

    /* Alt text : button under the alt textarea */
    function add_alt_button($textarea, attachment_id) {
        if (!$textarea || $textarea.dataset.wpuseoAiAlt) {
            return;
        }
        $textarea.dataset.wpuseoAiAlt = '1';
        var $button = el('button', {
                'type': 'button',
                'class': 'button-link',
                'style': 'display:block;margin:4px 0;text-align:left',
                'data-wpuseo-ai': 'attachment_alt',
                'data-wpuseo-post-id': String(attachment_id)
            }, wpuseo_ai.txt_button),
            /* The core description under the field already has the right layout. Modal view not in the DOM yet at render */
            describedby = $textarea.getAttribute('aria-describedby'),
            $description = describedby && ($textarea.closest('.attachment-details') || document).querySelector('#' + describedby);
        $button.wpuseo_field = $textarea;
        if ($description) {
            $description.insertAdjacentElement('afterbegin', $button);
        } else {
            $textarea.insertAdjacentElement('afterend', $button);
        }
    }

    if (typeof wpuseo_ai === 'undefined' || !wpuseo_ai.alt_nonce) {
        return;
    }

    /* Footer scripts run before DOMContentLoaded : media-views may come after this one, ACF moves the edit screen fields on ready */
    document.addEventListener('DOMContentLoaded', function() {
        /* Attachment edit screen */
        if (wpuseo_ai.alt_post_id) {
            add_alt_button(document.getElementById('attachment_alt'), wpuseo_ai.alt_post_id);
        }

        /* Media modal (sidebar and two columns views) */
        if (!window.wp || !wp.media || !wp.media.view.Attachment.Details) {
            return;
        }
        var Details = wp.media.view.Attachment.Details,
            render = Details.prototype.render;
        Details.prototype.render = function() {
            render.apply(this, arguments);
            if (this.model.get('wpuseoAiAlt')) {
                add_alt_button(this.el.querySelector('[data-setting="alt"] textarea'), this.model.get('id'));
            }
            return this;
        };
    });
}());

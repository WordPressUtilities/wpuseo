/* ----------------------------------------------------------
  WPU SEO link suggestions : TinyMCE plugin
---------------------------------------------------------- */

(function() {
    'use strict';

    var settings = null,
        $dialog = null,
        current = null,
        request_id = 0;

    /* The server turns non-breaking spaces into spaces : same length, so positions stay valid */
    function normalize_spaces(text) {
        return text.replace(/[\u00a0\u202f]/g, ' ');
    }

    var word_char = /[\p{L}\p{N}]/u,
        separator = '\u0000';

    /* Editor text as one string, with the text node behind each part.
       A separator between blocks and in place of links and headings, so a match never crosses them. */
    function get_text_map(root) {
        var map = {
                text: '',
                parts: []
            },
            walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
            previous_block = null,
            node;
        while ((node = walker.nextNode())) {
            var block = node.parentNode.closest('p,li,dd,dt,td,th,blockquote,pre,div') || root;
            if (block !== previous_block) {
                map.text += separator;
                previous_block = block;
            }
            if (node.parentNode.closest('a,h1,h2,h3,h4,h5,h6')) {
                map.text += separator;
                continue;
            }
            map.parts.push({
                node: node,
                start: map.text.length
            });
            map.text += normalize_spaces(node.nodeValue);
        }
        return map;
    }

    function get_node_position(map, offset, is_end) {
        for (var i = 0; i < map.parts.length; i++) {
            var part = map.parts[i],
                local = offset - part.start;
            if (local >= 0 && (is_end ? local <= part.node.nodeValue.length && local > 0 : local < part.node.nodeValue.length)) {
                return {
                    node: part.node,
                    offset: local
                };
            }
        }
        return false;
    }

    /* First match outside a word, as a DOM range, possibly across several text nodes (e.g. partly bold) */
    function find_passage(root, passage) {
        var map = get_text_map(root),
            pos;
        passage = normalize_spaces(passage);
        pos = map.text.indexOf(passage);
        while (pos > -1 && (word_char.test(map.text.charAt(pos - 1)) || word_char.test(map.text.charAt(pos + passage.length)))) {
            pos = map.text.indexOf(passage, pos + 1);
        }
        if (pos < 0) {
            return false;
        }
        var start = get_node_position(map, pos, false),
            end = get_node_position(map, pos + passage.length, true);
        if (!start || !end) {
            return false;
        }
        var range = root.ownerDocument.createRange();
        range.setStart(start.node, start.offset);
        range.setEnd(end.node, end.offset);
        return range;
    }

    function get_linked_urls() {
        var urls = [];
        window.tinymce.editors.forEach(function(ed) {
            if (!ed.getBody()) {
                return;
            }
            ed.getBody().querySelectorAll('a[href]').forEach(function($a) {
                urls.push($a.href);
            });
        });
        return urls;
    }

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
            'class': 'wpuseo-links',
            'aria-labelledby': 'wpuseo-links-title',
            'style': 'width:600px;max-width:90vw;max-height:80vh;padding:16px 20px;'
        });
        $dialog.appendChild(el('h2', {
            'id': 'wpuseo-links-title',
            'style': 'margin-top:0'
        }, settings.txt_title));
        $dialog.appendChild(el('div', {
            'class': 'wpuseo-links__content'
        }));
        var $footer = el('p', {
                'class': 'wpuseo-links__footer',
                'style': 'text-align:right;margin-bottom:0'
            }),
            $cancel = el('button', {
                'type': 'button',
                'class': 'button'
            }, settings.txt_cancel),
            $insert = el('button', {
                'type': 'button',
                'class': 'button button-primary wpuseo-links__insert',
                'style': 'margin-left:8px'
            }, settings.txt_insert);
        $cancel.addEventListener('click', function() {
            $dialog.close();
        });
        $insert.addEventListener('click', insert_links);
        $footer.appendChild($cancel);
        $footer.appendChild($insert);
        $dialog.appendChild($footer);
        document.body.appendChild($dialog);
        return $dialog;
    }

    function set_content(nodes, can_insert) {
        var $content = get_dialog().querySelector('.wpuseo-links__content');
        $content.textContent = '';
        nodes.forEach(function($node) {
            $content.appendChild($node);
        });
        /* WP admin .button sets display, which overrides the hidden attribute */
        $dialog.querySelector('.wpuseo-links__insert').style.display = can_insert ? '' : 'none';
    }

    function get_context(text, passage) {
        text = normalize_spaces(text);
        var pos = text.indexOf(normalize_spaces(passage));
        if (pos < 0) {
            return '';
        }
        var start = Math.max(0, pos - 60);
        var end = Math.min(text.length, pos + passage.length + 60);
        return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
    }

    function show_suggestions(suggestions, text) {
        var rows = [];
        suggestions.forEach(function(suggestion, i) {
            if (!find_passage(current.editor.getBody(), suggestion.passage)) {
                return;
            }
            var $row = el('fieldset', {
                'style': 'margin:0 0 16px;padding:0;border:0'
            });
            $row.appendChild(el('legend', {
                'style': 'font-weight:600;margin-bottom:4px'
            }, '« ' + suggestion.passage + ' »'));
            $row.appendChild(el('p', {
                'class': 'description',
                'style': 'margin:0 0 6px'
            }, get_context(text, suggestion.passage)));
            var choices = [{
                url: '',
                label: settings.txt_no_link
            }].concat(suggestion.pages.map(function(page) {
                return {
                    url: page.url,
                    label: page.title + ' (' + page.type + ')'
                };
            }));
            choices.forEach(function(choice, j) {
                var $label = el('label', {
                        'style': 'display:block;margin:2px 0'
                    }),
                    $input = el('input', {
                        'type': 'radio',
                        'name': 'wpuseo_link_' + i,
                        'value': choice.url,
                        'data-passage': suggestion.passage
                    });
                $input.checked = j === 0;
                $label.appendChild($input);
                $label.appendChild(document.createTextNode(' ' + choice.label));
                $row.appendChild($label);
            });
            rows.push($row);
        });
        if (!rows.length) {
            set_content([el('p', {}, settings.txt_none)], false);
            return;
        }
        set_content(rows, true);
    }

    function show_error(message, can_retry) {
        var nodes = [el('p', {}, message)];
        if (can_retry) {
            var $retry = el('button', {
                'type': 'button',
                'class': 'button'
            }, settings.txt_retry);
            $retry.addEventListener('click', analyze);
            nodes.push($retry);
        }
        set_content(nodes, false);
    }

    function analyze() {
        /* The modal is shared : ignore a response that is not the latest one */
        var id = ++request_id,
            data = new FormData();
        data.append('action', 'wpuseo_link_suggestions');
        data.append('nonce', settings.nonce);
        data.append('post_id', settings.post_id);
        data.append('text', current.text);
        get_linked_urls().forEach(function(url) {
            data.append('linked_urls[]', url);
        });

        set_content([el('p', {
            'role': 'status'
        }, settings.txt_loading)], false);

        fetch(settings.ajax_url, {
            method: 'POST',
            credentials: 'same-origin',
            body: data
        }).then(function(response) {
            return response.json();
        }).then(function(response) {
            if (id !== request_id) {
                return;
            }
            if (response.success) {
                show_suggestions(response.data.suggestions, current.text);
                return;
            }
            if (response.data && response.data.code === 'too_long') {
                show_error(settings.txt_too_long, false);
                return;
            }
            throw new Error('wpuseo_links');
        }).catch(function() {
            if (id === request_id) {
                show_error(settings.txt_error, true);
            }
        });
    }

    function insert_links() {
        var editor = current.editor,
            choices = Array.prototype.filter.call($dialog.querySelectorAll('input[type="radio"]:checked'), function($input) {
                return $input.value !== '';
            });
        if (choices.length) {
            /* One undo level for all the links. Each passage is searched again, as previous links change the nodes. */
            editor.undoManager.transact(function() {
                choices.forEach(function($input) {
                    /* ponytail: first occurrence in the whole editor, even if the analysis was limited to a selection */
                    var found = find_passage(editor.getBody(), $input.dataset.passage);
                    if (!found) {
                        return;
                    }
                    /* TinyMCE splits the formatting tags when the passage crosses them */
                    editor.selection.setRng(found);
                    editor.execCommand('mceInsertLink', false, {
                        href: $input.value
                    });
                });
            });
            editor.nodeChanged();
            editor.fire('change');
            editor.save();
        }
        $dialog.close();
    }

    window.tinymce.PluginManager.add('wpuseo_links', function(editor) {
        var param = editor.getParam('wpuseo_links');
        settings = settings || (typeof param === 'string' ? JSON.parse(param) : param);
        if (!settings) {
            return;
        }
        editor.addButton('wpuseo_links', {
            text: settings.txt_button,
            tooltip: settings.txt_button,
            onclick: function() {
                /* The editor is kept at opening : the modal is shared by all editors */
                current = {
                    editor: editor,
                    text: editor.selection.getContent({
                        format: 'text'
                    }).trim() || editor.getContent({
                        format: 'text'
                    })
                };
                get_dialog().showModal();
                analyze();
            }
        });
    });
}());

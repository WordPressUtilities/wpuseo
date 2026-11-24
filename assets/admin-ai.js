/* ----------------------------------------------------------
  WPU SEO AI generation
---------------------------------------------------------- */

(function() {
    'use strict';

    document.addEventListener('click', function(e) {
        var $button = e.target.closest('[data-wpuseo-ai]');
        if (!$button) {
            return;
        }

        var field_id = $button.dataset.wpuseoAi,
            $wrapper = $button.closest('td'),
            $field = $wrapper.querySelector('input[name$="' + field_id + '"], textarea[name$="' + field_id + '"]'),
            $status = $wrapper.querySelector('[data-wpuseo-ai-status]');
        if (!$field) {
            return;
        }

        var data = new FormData();
        data.append('action', 'wpuseo_ai_generate');
        data.append('nonce', wpuseo_ai.nonce);
        data.append('post_id', wpuseo_ai.post_id);
        data.append('field', field_id);

        $field.disabled = true;
        $button.disabled = true;
        $status.textContent = wpuseo_ai.txt_loading;

        fetch(wpuseo_ai.ajax_url, {
            method: 'POST',
            credentials: 'same-origin',
            body: data
        }).then(function(response) {
            return response.json();
        }).then(function(response) {
            if (!response.success) {
                throw new Error('wpuseo_ai');
            }
            $field.value = response.data.text;
            $field.dispatchEvent(new Event('input', {
                bubbles: true
            }));
            $field.dispatchEvent(new Event('change', {
                bubbles: true
            }));
            $status.textContent = '';
        }).catch(function() {
            $status.textContent = wpuseo_ai.txt_error;
        }).finally(function() {
            $field.disabled = false;
            $button.disabled = false;
        });
    });
}());

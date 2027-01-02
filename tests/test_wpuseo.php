<?php
defined('ABSPATH') || die;
/**
 * Class test_WPUSEO
 *
 * @package Wpuseo
 */

/**
 * Sample test case.
 */
class test_WPUSEO extends WP_UnitTestCase {

    public $demo_plugin;

    /* Post */
    public $post_title = 'My Post Title';
    public $post_content = 'The world needs dreamers and the world needs doers. But above all, the world needs dreamers who do — Sarah Ban Breathnach. é!"';
    public $post_item = false;

    /* Category */
    public $cat_title = 'My Category Title';
    public $cat_content = 'The world needs dreamers and the world needs doers. But above all, the world needs dreamers who do — Sarah Ban Breathnach. é!"';
    public $cat_item = false;

    /* CPT */
    public $cpt_name = 'My WPUSEO CPT';
    public $cpt_id = 'wpuposttype';

    public function setUp(): void{
        $this->demo_plugin = new WPUSEO;
        $this->demo_plugin->init();

        /* Create post item */
        $this->post_item = wp_insert_post(array(
            'post_status' => 'publish',
            'post_type' => 'post',
            'post_title' => $this->post_title,
            'post_content' => $this->post_content
        ));

        /* Post type */
        register_post_type($this->cpt_id, array(
            'public' => true,
            'has_archive' => true,
            'label' => $this->cpt_name
        ));
        wp_insert_post(array(
            'post_status' => 'publish',
            'post_type' => $this->cpt_id,
            'post_title' => 'Post Title',
            'post_content' => 'Post Content'
        ));
        flush_rewrite_rules();
    }

    // Test meta conversion
    public function test_convert_metas() {
        do_action('init');
        $out = $this->demo_plugin->special_convert_array_html(array(
            array('name' => 'test')
        ));
        $out = trim($out);
        $this->assertEquals('<meta name="test" />', $out);
    }

    // Test Twitter Username Validity
    public function test_twitter_username() {
        $this->assertFalse($this->demo_plugin->testTwitterUsername('@<az>'));
        $this->assertTrue($this->demo_plugin->testTwitterUsername('@Darklg'));
    }

    /* ----------------------------------------------------------
      Home
    ---------------------------------------------------------- */

    public function test_home_metas() {
        $this->go_to('/');
        $blogname = get_option('blogname');

        /* Check format */
        $metas = $this->demo_plugin->get_metas();
        $this->assertTrue(is_array($metas));
        $this->assertTrue(isset($metas['metas']['description']));

        /* Description
        -------------------------- */
        /* Empty desc */
        update_option('blogdescription', '');
        $metas = $this->demo_plugin->get_metas();
        $this->assertTrue(empty($metas['metas']['description']['content']));

        /* Social */

        /* Default desc */
        $test_str = 'Lorem ipsum';
        update_option('blogdescription', $test_str);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['description']['content'], $test_str);

        /* Long description should be cutted */
        $test_str = str_repeat('a ', 150);
        $test_str2 = str_repeat('a ', 100) . '...';
        update_option('blogdescription', $test_str);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['description']['content'], $test_str2);

        /* Long description with a long word should be cutted */
        $test_str = str_repeat('a', 300);
        $test_str2 = str_repeat('a', 200) . ' ...';
        update_option('blogdescription', $test_str);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['description']['content'], $test_str2);

        /* Home meta desc should be used */
        $test_str3 = 'Lorem ipsum';
        update_option('wpu_home_meta_description', $test_str3);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['description']['content'], $test_str3);

        /* HTML Should be removed */
        $test_str4 = 'Lorem <strong>ipsum</strong>';
        update_option('wpu_home_meta_description', $test_str4);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['description']['content'], $test_str3);

        /* Social : Facebook
        -------------------------- */

        /* Disabled by default */
        $this->assertFalse(isset($metas['metas']['og_description']));

        /* Enabled */
        $this->demo_plugin->enable_facebook_metas = true;
        $metas = $this->demo_plugin->get_metas();
        $this->assertTrue(isset($metas['metas']['og_description']));
        $this->assertTrue(isset($metas['metas']['og_title']));

        /* Value loaded from  */
        $this->assertEquals($metas['metas']['og_description']['content'], $test_str3);
        $this->assertEquals($metas['metas']['og_title']['content'], $blogname);

        /* Social : Twitter
        -------------------------- */

        /* Disabled by default */
        $this->assertFalse(isset($metas['metas']['twitter_description']));

        /* Enabled */
        $this->demo_plugin->enable_twitter_metas = true;
        $metas = $this->demo_plugin->get_metas();
        $this->assertTrue(isset($metas['metas']['twitter_description']));
        $this->assertTrue(isset($metas['metas']['twitter_title']));

        /* Value loaded from  */
        $this->assertEquals($metas['metas']['twitter_description']['content'], $test_str3);
        $this->assertEquals($metas['metas']['twitter_title']['content'], $blogname);

        /* Test hooks
        -------------------------- */

        add_filter('wpuseo__prepare_text__before', function ($text, $context) {
            if (!is_home()) {
                return $text;
            }
            if ($context == 'facebook_description') {
                return 'fbdesc';
            }
            if ($context == 'facebook_title') {
                return 'fbtitle';
            }
            if ($context == 'twitter_description') {
                return 'twdesc';
            }
            if ($context == 'twitter_title') {
                return 'twtitle';
            }
            return $text;
        }, 10, 2);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['og_title']['content'], 'fbtitle');
        $this->assertEquals($metas['metas']['og_description']['content'], 'fbdesc');
        $this->assertEquals($metas['metas']['twitter_title']['content'], 'twtitle');
        $this->assertEquals($metas['metas']['twitter_description']['content'], 'twdesc');

    }

    function test_single_metas() {
        $this->go_to(get_permalink($this->post_item));

        /* Default metas
        -------------------------- */

        $this->demo_plugin->enable_facebook_metas = true;
        $this->demo_plugin->enable_twitter_metas = true;
        $metas = $this->demo_plugin->get_metas();

        /* Default description */
        $this->assertEquals($metas['metas']['description']['content'], $this->post_content);

        /* Social */
        $this->assertEquals($metas['metas']['og_title']['content'], $this->post_title);
        $this->assertEquals($metas['metas']['og_description']['content'], $this->post_content);
        $this->assertEquals($metas['metas']['twitter_title']['content'], $this->post_title);
        $this->assertEquals($metas['metas']['twitter_description']['content'], $this->post_content);

        /* Hooks */
        add_filter('wpuseo__prepare_text__before', function ($text, $context) {
            if (!is_single()) {
                return $text;
            }
            if ($context == 'facebook_description') {
                return 'fbdesc';
            }
            if ($context == 'facebook_title') {
                return 'fbtitle';
            }
            if ($context == 'twitter_description') {
                return 'twdesc';
            }
            if ($context == 'twitter_title') {
                return 'twtitle';
            }
            return $text;
        }, 10, 2);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['og_title']['content'], 'fbtitle');
        $this->assertEquals($metas['metas']['og_description']['content'], 'fbdesc');
        $this->assertEquals($metas['metas']['twitter_title']['content'], 'twtitle');
        $this->assertEquals($metas['metas']['twitter_description']['content'], 'twdesc');
    }

    function test_category_metas() {

        $this->cat_title = $this->cat_title . ' ' . time();

        /* Create category */
        $this->cat_item = wp_insert_category(array(
            'cat_name' => $this->cat_title,
            'category_description' => $this->cat_content
        ));

        /* Assign category */
        wp_set_post_categories($this->post_item, array($this->cat_item));

        $this->go_to(get_category_link($this->cat_item));

        /* Default metas
            -------------------------- */

        $this->demo_plugin->enable_facebook_metas = true;
        $this->demo_plugin->enable_twitter_metas = true;
        $metas = $this->demo_plugin->get_metas();

        /* Default description */
        $this->assertEquals($metas['metas']['description']['content'], $this->cat_content);

        /* Social */
        $this->assertEquals($metas['metas']['og_title']['content'], $this->cat_title);
        $this->assertEquals($metas['metas']['og_description']['content'], $this->cat_content);
        $this->assertEquals($metas['metas']['twitter_title']['content'], $this->cat_title);
        $this->assertEquals($metas['metas']['twitter_description']['content'], $this->cat_content);

        /* Hooks */
        add_filter('wpuseo__prepare_text__before', function ($text, $context) {
            if (!is_category()) {
                return $text;
            }
            if ($context == 'facebook_description') {
                return 'fbdesc';
            }
            if ($context == 'facebook_title') {
                return 'fbtitle';
            }
            if ($context == 'twitter_description') {
                return 'twdesc';
            }
            if ($context == 'twitter_title') {
                return 'twtitle';
            }
            return $text;
        }, 10, 2);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['og_title']['content'], 'fbtitle');
        $this->assertEquals($metas['metas']['og_description']['content'], 'fbdesc');
        $this->assertEquals($metas['metas']['twitter_title']['content'], 'twtitle');
        $this->assertEquals($metas['metas']['twitter_description']['content'], 'twdesc');

    }

    function test_cpt_metas() {
        $this->go_to(get_post_type_archive_link($this->cpt_id));

        $this->demo_plugin->enable_facebook_metas = true;
        $this->demo_plugin->enable_twitter_metas = true;

        /* Not enabled by default */
        $metas = $this->demo_plugin->get_metas();
        $this->assertFalse(isset($metas['metas']['description']));

        /* Enabled */
        $this->demo_plugin->boxes_pt_with_archive[] = $this->cpt_id;
        $metas = $this->demo_plugin->get_metas();

        /* Default description */
        $this->assertEquals($metas['metas']['description']['content'], $this->cpt_name);

        /* Social */
        $this->assertEquals($metas['metas']['og_title']['content'], $this->cpt_name);
        $this->assertEquals($metas['metas']['og_description']['content'], $this->cpt_name);
        $this->assertEquals($metas['metas']['twitter_title']['content'], $this->cpt_name);
        $this->assertEquals($metas['metas']['twitter_description']['content'], $this->cpt_name);

        /* Hooks */
        add_filter('wpuseo__prepare_text__before', function ($text, $context) {
            if (!is_post_type_archive($this->cpt_id)) {
                return $text;
            }
            if ($context == 'facebook_description') {
                return 'fbdesc';
            }
            if ($context == 'facebook_title') {
                return 'fbtitle';
            }
            if ($context == 'twitter_description') {
                return 'twdesc';
            }
            if ($context == 'twitter_title') {
                return 'twtitle';
            }
            return $text;
        }, 10, 2);
        $metas = $this->demo_plugin->get_metas();
        $this->assertEquals($metas['metas']['og_title']['content'], 'fbtitle');
        $this->assertEquals($metas['metas']['og_description']['content'], 'fbdesc');
        $this->assertEquals($metas['metas']['twitter_title']['content'], 'twtitle');
        $this->assertEquals($metas['metas']['twitter_description']['content'], 'twdesc');

    }

    function test_canonical() {
        $post_id = self::factory()->post->create();
        $default = wp_get_canonical_url($post_id);
        $this->assertEquals($default, get_permalink($post_id));
        update_post_meta($post_id, 'wpuseo_post_canonical', 'https://example.com/canonical/');
        $this->assertEquals(wp_get_canonical_url($post_id), 'https://example.com/canonical/');
        $this->assertNotContains('wpuseo_post_canonical', $this->demo_plugin->pll_copy_post_metas(array('wpuseo_post_canonical', 'foo')));
    }

    function test_ai_content() {
        $post_id = self::factory()->post->create(array(
            'post_title' => 'My title',
            'post_content' => '<!-- wp:paragraph --><p>Hello   <b>world</b></p><!-- /wp:paragraph -->'
        ));
        $this->assertEquals("Title: My title\n\nContent: Hello world", $this->demo_plugin->get_ai_content($post_id));
        $long_id = self::factory()->post->create(array('post_content' => str_repeat('é', 12000)));
        $this->assertEquals(10000, mb_substr_count($this->demo_plugin->get_ai_content($long_id), 'é'));
        $empty_id = self::factory()->post->create(array('post_content' => '<!-- wp:spacer /-->'));
        $this->assertSame('', $this->demo_plugin->get_ai_content($empty_id));
    }

    function test_fake_files() {
        update_option('wpu_seo_robots_txt_content', "User-agent: *\r\nDisallow: /custom/  ");
        $this->assertEquals('native', $this->demo_plugin->robots_txt('native', '0'));
        $this->assertEquals("User-agent: *\nDisallow: /custom/\n", $this->demo_plugin->robots_txt('native', '1'));
        $this->assertSame('', $this->demo_plugin->get_fake_file_content('foo'));

        /* AI training bots */
        update_option('wpu_seo_robots_block_ai', '0');
        $this->assertStringNotContainsString('GPTBot', $this->demo_plugin->robots_txt('native', '1'));
        update_option('wpu_seo_robots_block_ai', '1');
        $this->assertEquals('native', $this->demo_plugin->robots_txt('native', '0'));
        $content = $this->demo_plugin->robots_txt('native', '1');
        $this->assertStringStartsWith("User-agent: *\nDisallow: /custom/\n\nUser-agent: GPTBot\nDisallow: /\n", $content);
        $this->assertStringNotContainsString('OAI-SearchBot', $content);

        /* A bot with its own rules is skipped, a bot named in a comment is not */
        update_option('wpu_seo_robots_txt_content', "# ClaudeBot\nuser-agent: gptbot\nAllow: /blog/");
        $content = $this->demo_plugin->robots_txt('native', '1');
        $this->assertStringNotContainsString('User-agent: GPTBot', $content);
        $this->assertStringContainsString("User-agent: ClaudeBot\nDisallow: /\n", $content);
    }

    function test_ai_capability() {
        $this->assertEquals('edit_posts', $this->demo_plugin->get_ai_capability());
        $filter = function () {
            return 'manage_options';
        };
        add_filter('wpuseo__ai_capability', $filter);
        $this->assertEquals('manage_options', $this->demo_plugin->get_ai_capability());
        remove_filter('wpuseo__ai_capability', $filter);
    }

    function test_llms_txt_auto() {
        update_option('blog_public', '1');
        update_option('wpu_seo_llms_txt_auto', '1');
        $old_id = self::factory()->post->create(array('post_title' => 'Old important post', 'post_date' => '2000-01-01 00:00:00'));
        update_post_meta($old_id, 'wpuseo_important_content', '1');
        self::factory()->post->create(array('post_title' => 'Recent post'));
        $hidden_id = self::factory()->post->create(array('post_title' => 'Hidden post'));
        update_post_meta($hidden_id, 'wpuseo_hide_search', '1');

        $content = $this->demo_plugin->get_fake_file_content('llms');
        $this->assertLessThan(strpos($content, 'Recent post'), strpos($content, 'Old important post'));
        $this->assertStringNotContainsString('Hidden post', $content);
    }
}

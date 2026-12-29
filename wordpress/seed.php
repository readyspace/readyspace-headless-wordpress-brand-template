<?php
// Run only on a disposable installation, through WP-CLI or the Playground blueprint.
function rs_seed(array $data, bool $apply = false): array {
    $key = 'rs_brand_seed';
    $prior = get_option($key);
    if ($prior) {
        if ($prior['id'] !== $data['id'] || empty($prior['complete'])) {
            throw new RuntimeException('Different or interrupted seed. Restore the disposable snapshot.');
        }
        return $prior;
    }
    if (get_option('show_on_front') !== 'posts' || get_option('page_for_posts') ||
        get_option('page_on_front') || !empty(get_nav_menu_locations()['primary']) ||
        wp_get_nav_menu_object('Brand navigation')) {
        throw new RuntimeException('Existing homepage or menu. Use a fresh disposable site.');
    }
    $state = ['id'=>$data['id'], 'posts'=>[], 'media'=>[], 'complete'=>false];
    foreach ($data['items'] as $row) {
        if (get_page_by_path($row['slug'], OBJECT, ['post','page','attachment'])) {
            throw new RuntimeException('Slug conflict at '.$row['slug']);
        }
        $state['posts'][$row['slug']] = null;
    }
    if (!$apply) return $state;
    if (!add_option($key, $state, '', false)) throw new RuntimeException('Seed lock failed');
    $check = static function($result) {
        if (is_wp_error($result) || !$result) throw new RuntimeException('Seed failed. Restore snapshot.');
        return $result;
    };
    $menu = $check(wp_create_nav_menu('Brand navigation'));
    require_once ABSPATH.'wp-admin/includes/image.php';
    foreach ($data['items'] as $row) {
        $html = $row['html'];
        if (!empty($row['art'])) {
            $file = wp_upload_bits(sanitize_file_name($row['art']), null, base64_decode($row['image'], true));
            if ($file['error']) throw new RuntimeException('Upload failed');
            $media = $check(wp_insert_attachment(['post_title'=>$row['alt'],
                'post_mime_type'=>$file['type'],'post_status'=>'inherit'], $file['file'], 0, true));
            wp_update_attachment_metadata($media, wp_generate_attachment_metadata($media, $file['file']));
            update_post_meta($media,'_wp_attachment_image_alt',$row['alt']);
            $html = str_replace('/brand-assets/'.$row['art'], esc_url_raw($file['url']), $html);
            $state['media'][$row['slug']] = $media;
        }
        $type = $row['kind']==='article' ? 'post' : 'page';
        $id = $check(wp_insert_post(wp_slash(['post_type'=>$type, 'post_status'=>'publish',
            'post_name'=>$row['slug'], 'post_title'=>$row['title'], 'post_content'=>$html]), true));
        if (get_post_field('post_name',$id)!==$row['slug']) throw new RuntimeException('Slug changed');
        $state['posts'][$row['slug']] = $id;
        update_post_meta($id, 'rank_math_title', $row['title']);
        if ($row['kind']==='home') $front=$id;
        if ($row['kind']==='listing') $listing=$id;
        if (!empty($row['nav'])) {
            $check(wp_update_nav_menu_item($menu,0,['menu-item-title'=>$row['nav'],
                'menu-item-object'=>$type, 'menu-item-object-id'=>$id, 'menu-item-type'=>'post_type',
                'menu-item-status'=>'publish']));
        }
    }
    set_theme_mod('nav_menu_locations', array_merge(get_nav_menu_locations(),['primary'=>$menu]));
    update_option('page_on_front',$front);
    update_option('page_for_posts',$listing);
    update_option('show_on_front','page');
    flush_rewrite_rules(false);
    $state['complete']=true;
    update_option($key,$state);
    return $state;
}
if (defined('WP_CLI') && WP_CLI && isset($args)) {
    if (wp_get_environment_type() !== 'local') WP_CLI::error('Use a disposable local instance.');
    $input=json_decode(file_get_contents($args[0]),true,512,JSON_THROW_ON_ERROR);
    $apply=($args[1]??'')==='apply-disposable';
    WP_CLI::line(wp_json_encode(rs_seed($input,$apply)));
}

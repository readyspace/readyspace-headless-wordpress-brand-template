// Test the shipped frontend operations against a disposable directory installation.
import {
  readinessQuery,
  uriQuery,
  menuQuery,
  postsQuery,
  previewQuery,
  sitemapQueries,
} from '../src/lib/operations.mjs';

import { readFileSync } from 'node:fs';
import { seed } from './seed.mjs';
const id = process.argv[2] || 'wheelhouse';
const pack = seed(id);
const loader = readFileSync('wordpress/seed.php', 'utf8').replace('<?php', '');
const payload = Buffer.from(JSON.stringify(pack)).toString('base64');
const install = (slug) => ({
  step: 'installPlugin',
  pluginData: { resource: 'url', url: 'https://downloads.wordpress.org/plugin/' + slug + '.zip' },
  options: { activate: true },
});
const php = (code) => ({
  step: 'runPHP',
  code:
    "<?php require '/wordpress/wp-load.php'; wp_set_current_user(0); try { (static function () {\n" +
    code +
    '\n})(); } catch (Throwable $e) { echo $e->getMessage(); exit(1); }',
});
const read = (query) => `
$query = '${query}';
foreach (['post','page'] as $type) {
    $id = get_option("migration_$type");
    $result = graphql(['query'=>$query, 'variables'=>['uri'=>"/migration-$type/", 'after'=>null, 'first'=>10]]);
    if (!empty($result['errors'])) throw new RuntimeException(json_encode($result['errors']));
    $node = $result['data']['nodeByUri'] ?? null;
    $seo = $node['headlessSeo'] ?? null;
`;

const steps = [
  install('wp-graphql.2.23.1'),
  install('seo-by-rank-math.1.0.280'),
  {
    step: 'setSiteOptions',
    options: {
      permalink_structure: '/%postname%/',
      blog_public: 1,
      rank_math_registration_skip: true,
      rank_math_wizard_completed: true,
      rank_math_modules: ['rich-snippet', 'sitemap'],
      'rank-math-options-general': { headless_support: 'on' },
      headless_bridge_settings: {
        frontend_origin: 'https://example.com',
        public_post_types: ['post', 'page'],
        graphql: true,
        seo: true,
        metadata: false,
      },
    },
  },
  install('readyspace-headless-seo-bridge-for-rank-math.0.4.0'),
  php(`
    foreach (['post','page'] as $type) {
        $id = wp_insert_post(['post_type'=>$type, 'post_name'=>"migration-$type",
          'post_title'=>"Fixture $type", 'post_status'=>'publish', 'post_content'=>'Fixture body']);
        if (!$id) throw new RuntimeException('Fixture creation failed');
        update_option("migration_$type", $id);
        update_post_meta($id, 'rank_math_title', "Directory $type");
    }
    $home = wp_insert_post(['post_type'=>'page', 'post_title'=>'Home fixture', 'post_status'=>'publish']);
    update_option('page_on_front', $home);
    update_option('show_on_front', 'page');
    update_post_meta($home, 'rank_math_title', 'Directory home');
    flush_rewrite_rules(false);
  `),
  ...[readinessQuery, uriQuery].map((query) =>
    php(
      read(query) +
        `
      if (($node['__typename'] ?? '') !== ucfirst($type) || $node['status'] !== 'publish' ||
          $node['isRestricted'] !== false || $node['hasPassword'] !== false ||
          $node['databaseId'] !== (int)$id || ($seo['postId'] ?? null) !== (int)$id ||
          $seo['canonical'] !== "https://example.com/migration-$type/" ||
          $seo['title'] !== "Directory $type" || empty($seo['robots']['robots'])) {
          throw new RuntimeException('Public directory contract failed: '.json_encode([$type,$id,$node['databaseId'] ?? null,$seo['postId'] ?? null,$seo['title'] ?? null,$seo['canonical'] ?? null]));
      }
  }`,
    ),
  ),
  php(`
    register_nav_menus(['primary'=>'Primary']);
    $run = static function ($query,$variables) {
      $result = graphql(['query'=>$query, 'variables'=>$variables]);
      if (!empty($result['errors'])) throw new RuntimeException(json_encode($result['errors']));
      return $result['data'];
    };
    foreach (['${readinessQuery}', '${uriQuery}'] as $operation) {
      $home = $run($operation, ['uri'=>'/','first'=>10,'after'=>null])['nodeByUri'];
      if (($home['headlessSeo']['postId'] ?? null) !== (int)get_option('page_on_front') ||
          $home['headlessSeo']['title'] !== 'Directory home' ||
          $home['headlessSeo']['canonical'] !== 'https://example.com/') {
        throw new RuntimeException('Static front page SEO failed: '.json_encode($home['headlessSeo'] ?? null));
      }
    }
    $run('${menuQuery}', ['location'=>'PRIMARY']);
    $run('${postsQuery}', ['first'=>10,'after'=>null]);
    foreach (['posts'=>'${sitemapQueries.posts}', 'pages'=>'${sitemapQueries.pages}'] as $field=>$document) {
      $nodes = $run($document, ['after'=>null])[$field]['nodes'];
      $id = (int)get_option('migration_'.rtrim($field,'s'));
      $found = false;
      foreach ($nodes as $node) {
        if ($node['databaseId'] === $id && ($node['headlessSeo']['postId'] ?? null) === $id) $found = true;
      }
      if (!$found) throw new RuntimeException('Sitemap identity failed for '.$field);
    }
    wp_set_current_user(1);
    $draft = wp_insert_post(['post_type'=>'post','post_title'=>'Draft fixture','post_status'=>'draft']);
    $preview = $run('${previewQuery}', ['id'=>(string)$draft]);
    if (empty($preview['contentNode']) || isset($preview['contentNode']['headlessSeo'])) {
      throw new RuntimeException('Preview must load separately from public SEO');
    }
  `),
  php(`
    wp_update_post(['ID'=>get_option('migration_post'), 'post_status'=>'private']);
    wp_update_post(['ID'=>get_option('migration_page'), 'post_password'=>'fixture-only']);
  `),
  ...[readinessQuery, uriQuery].map((query) =>
    php(
      read(query) +
        `
      if ($seo !== null || (($node['status']??'')==='publish' && ($node['isRestricted']??true)===false && ($node['hasPassword']??true)===false)) throw new RuntimeException('Withdrawn content exposed SEO');
  }
  echo 'Public Post and Page directory checks and SEO withdrawal passed';`,
    ),
  ),
];

steps.push(
  php(`
    wp_update_post(['ID'=>get_option('migration_post'),'post_status'=>'draft']);
    wp_trash_post((int)get_option('migration_page'));
    update_option('show_on_front','posts');
    update_option('page_on_front',0);
  `),
  php(
    read(uriQuery) +
      `
      if ($seo!==null || ($node['status']??null)==='publish') throw new RuntimeException('Draft or trash leaked');
    }
    wp_set_current_user(1);
    register_nav_menus(['primary'=>'Primary']);
    ${loader}
    $data=json_decode(base64_decode('${payload}'),true,512,JSON_THROW_ON_ERROR);
    $plan=rs_seed($data);
    if ($plan['complete'] || get_option('rs_brand_seed')) throw new RuntimeException('Dry run wrote data');
    $state=rs_seed($data,true);
    $id=$state['posts']['home'];
    $old=get_post_field('post_content',$id);
    $img=wp_get_attachment_url($state['media']['home']);
    if (!str_contains($old,$img) || !has_block('core/heading',$old)) throw new RuntimeException('Missing original blocks');
    $edited=str_replace([$data['items'][0]['title'],$img],['Revised headline','https://cms.example.com/wp-content/uploads/revised.png'],$old);
    wp_update_post(wp_slash(['ID'=>$id,'post_content'=>$edited]));
    if ($state!==rs_seed($data,true) || get_post_field('post_content',$id)!==$edited) throw new RuntimeException('Rerun overwrote edits');
  `,
  ),
  php(`
    register_nav_menus(['primary'=>'Primary']);
    $res=graphql(['query'=>'${uriQuery}','variables'=>['uri'=>'/','after'=>null,'first'=>10]]);
    $node=$res['data']['nodeByUri']??null;
    if (!empty($res['errors'])||!str_contains($node['content']??'','Revised headline')||
        !str_contains($node['content'],'revised.png')||$node['databaseId']!==$node['headlessSeo']['postId'])
        throw new RuntimeException('Edited home did not reach anonymous GraphQL '.json_encode($res['errors']??[]));
    $menu=graphql(['query'=>'${menuQuery}','variables'=>['location'=>'PRIMARY']]);
    if(empty($menu['data']['menuItems']['nodes']))throw new RuntimeException('Empty seeded menu');
    echo 'Brand seed, editor preservation, menu and anonymous GraphQL passed';
  `),
);
console.log(JSON.stringify({ preferredVersions: { php: '8.3', wp: '6.8.3' }, steps }));

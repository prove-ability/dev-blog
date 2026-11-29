// Build-time enhancement: links work without client JavaScript or custom gestures.
export default function imageLinks() {
  return function transform(tree) {
    function walk(node, linked = false) {
      if (!node.children) return;
      node.children = node.children.map(child => {
        if (child.type === 'element' && child.tagName === 'img' && !linked) {
          const {src, alt} = child.properties || {};
          // Enhance authored local content images, not decorative or external media.
          if (typeof src === 'string' && src.startsWith('/images/') && alt) {
            const diagram = /\.svg(?:[?#]|$)/i.test(src);
            return {
              type: 'element', tagName: 'a',
              properties: {href: src, target: '_blank', rel: ['noopener'], className: ['image-original', ...(diagram ? ['image-diagram'] : [])]},
              children: [child, {type: 'element', tagName: 'span', properties: {className: ['image-original-label']}, children: [{type: 'text', value: '원본 크게 보기 ↗ (새 탭)'}]}]
            };
          }
        }
        walk(child, linked || child.tagName === 'a');
        return child;
      });
    }
    walk(tree);
  };
}

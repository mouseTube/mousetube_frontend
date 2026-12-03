<script lang="ts">
// The text of a news, with its formatting and its links. A render function, so that no space of a
// template slips between the pieces.
import { defineComponent, h, type VNode } from 'vue';
import { newsBlocks, newsParts } from '@/composables/newsText';

const TAGS = [
  ['sup', 'sup'],
  ['sub', 'sub'],
  ['strike', 's'],
  ['underline', 'u'],
  ['italic', 'em'],
  ['bold', 'strong'],
] as const;

const inline = (text: string) =>
  newsParts(text).map((part) => {
    let piece: VNode | string = part.text;
    for (const [mark, tag] of TAGS) if (part[mark]) piece = h(tag, [piece]);
    if (!part.href) return piece;
    const link = {
      href: part.href,
      target: '_blank',
      rel: 'noopener noreferrer',
      class: 'news-inline',
    };
    return h('a', link, [piece]);
  });

export default defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    return () =>
      h(
        'div',
        { class: 'news-text text-body-1' },
        newsBlocks(props.text).map((block) => {
          if (block.type === 'list')
            return h(
              'ul',
              block.items.map((item) => h('li', inline(item)))
            );
          return h(block.type === 'heading' ? 'h2' : 'p', inline(block.text));
        })
      );
  },
});
</script>

<style scoped>
.news-text {
  overflow-wrap: anywhere;
}
.news-text p {
  margin: 0;
  white-space: pre-line;
}
.news-text ul {
  padding-left: 1.5em;
  list-style: disc;
}
.news-text h2 {
  font-size: 1.1rem;
  font-weight: 700;
}
.news-text > * + * {
  margin-top: 12px;
}
.news-inline {
  color: #222;
  text-decoration: underline;
  text-decoration-color: #bbb;
  text-underline-offset: 3px;
}
.news-inline:hover {
  text-decoration-color: #c62828;
}
</style>

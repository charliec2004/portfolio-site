const WORDS_PER_MINUTE = 230;

function countWords(node) {
  if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
    return node.value.split(/\s+/).filter(Boolean).length;
  }
  return (node.children ?? []).reduce((total, child) => total + countWords(child), 0);
}

/** Adds `export const readingTime = <minutes>` to every MDX post. */
export default function remarkReadingTime() {
  return (tree) => {
    const minutes = Math.max(1, Math.round(countWords(tree) / WORDS_PER_MINUTE));
    tree.children.push({
      type: 'mdxjsEsm',
      value: '',
      data: {
        estree: {
          type: 'Program',
          sourceType: 'module',
          body: [{
            type: 'ExportNamedDeclaration',
            specifiers: [],
            source: null,
            declaration: {
              type: 'VariableDeclaration',
              kind: 'const',
              declarations: [{
                type: 'VariableDeclarator',
                id: { type: 'Identifier', name: 'readingTime' },
                init: { type: 'Literal', value: minutes, raw: String(minutes) },
              }],
            },
          }],
        },
      },
    });
  };
}

import { Children, isValidElement } from 'react';
import Callout from './Callout';
import CodeBlock from './CodeBlock';
import Figure from './Figure';
import PullQuote from './PullQuote';

function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (isValidElement(node)) return textOf(node.props.children);
  return Children.toArray(node).map(textOf).join('');
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Section headings get ids so they can be linked to directly.
function heading(Tag) {
  return function Heading({ id, children, ...props }) {
    return <Tag id={id ?? slugify(textOf(children))} {...props}>{children}</Tag>;
  };
}

function Table(props) {
  return (
    <div className="table-scroll" tabIndex={0} role="group" aria-label="Table">
      <table {...props} />
    </div>
  );
}

/** Markdown elements and the custom components posts can use without importing. */
export const MDX_COMPONENTS = {
  h2: heading('h2'),
  h3: heading('h3'),
  pre: CodeBlock,
  table: Table,
  Callout,
  Figure,
  PullQuote,
};

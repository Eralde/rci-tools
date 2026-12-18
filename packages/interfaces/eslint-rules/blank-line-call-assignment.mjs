const isCallExpression = (expression) => {
  if (expression.type === 'CallExpression') {
    return true;
  }

  return expression.type === 'ChainExpression' && expression.expression.type === 'CallExpression';
};

const isCallStatement = (statement) => {
  if (statement.type !== 'ExpressionStatement') {
    return false;
  }

  const {expression} = statement;

  return expression.type === 'AwaitExpression'
    ? isCallExpression(expression.argument)
    : isCallExpression(expression);
};

const isAssignmentStatement = (statement) => {
  if (statement.type === 'VariableDeclaration') {
    return ['const', 'let', 'var'].includes(statement.kind);
  }

  return statement.type === 'ExpressionStatement' && statement.expression.type === 'AssignmentExpression';
};

const hasBlankLineBetween = (sourceCode, previous, next) => {
  const lines = sourceCode.lines.slice(previous.loc.end.line, next.loc.start.line - 1);

  return lines.some((line) => line.trim() === '');
};

const getCommentsBetween = (sourceCode, previous, next) => {
  return sourceCode.getAllComments().filter((comment) => {
    return comment.range[0] >= previous.range[1] && comment.range[1] <= next.range[0];
  });
};

const getFix = (sourceCode, fixer, previous, next) => {
  const newline = sourceCode.text.includes('\r\n') ? '\r\n' : '\n';
  const comments = getCommentsBetween(sourceCode, previous, next);

  if (previous.loc.end.line === next.loc.start.line) {
    const lastComment = comments.at(-1);
    const rangeStart = lastComment?.range[1] ?? previous.range[1];
    const line = sourceCode.lines[next.loc.start.line - 1];
    const indent = /^[\t ]*/.exec(line)?.[0] ?? '';

    return fixer.replaceTextRange([rangeStart, next.range[0]], `${newline}${newline}${indent}`);
  }

  const trailingCommentEndLine = comments.reduce((line, comment) => {
    return comment.loc.start.line <= previous.loc.end.line ? Math.max(line, comment.loc.end.line) : line;
  }, previous.loc.end.line);
  const leadingComment = comments.find((comment) => comment.loc.start.line > trailingCommentEndLine);
  const insertionLine = leadingComment?.loc.start.line ?? Math.max(next.loc.start.line, trailingCommentEndLine + 1);
  const insertionIndex = sourceCode.getIndexFromLoc({line: insertionLine, column: 0});

  return fixer.insertTextBeforeRange([insertionIndex, insertionIndex], newline);
};

export default {
  meta: {
    type: 'layout',
    docs: {
      description: 'Require a blank line between call and assignment statements in the same block.',
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      blankLine: 'Add a blank line between call and assignment statements.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;

    return {
      BlockStatement(node) {
        for (let index = 1; index < node.body.length; index += 1) {
          const previous = node.body[index - 1];
          const next = node.body[index];

          if (!previous || !next || hasBlankLineBetween(sourceCode, previous, next)) {
            continue;
          }

          const isCallAssignment = isCallStatement(previous) && isAssignmentStatement(next);
          const isAssignmentCall = isAssignmentStatement(previous) && isCallStatement(next);

          if (isCallAssignment || isAssignmentCall) {
            context.report({
              node: next,
              messageId: 'blankLine',
              fix: (fixer) => getFix(sourceCode, fixer, previous, next),
            });
          }
        }
      },
    };
  },
};

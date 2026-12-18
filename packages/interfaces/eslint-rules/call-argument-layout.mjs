const getLineIndent = (sourceCode, line) => {
  return /^[\t ]*/.exec(sourceCode.lines[line - 1])?.[0] ?? '';
};

const shiftBlock = (sourceCode, node, targetIndent, range = node.range) => {
  const raw = sourceCode.text.slice(range[0], range[1]);
  const originalIndent = getLineIndent(sourceCode, sourceCode.getLocFromIndex(range[0]).line);
  const indentDelta = targetIndent.length - originalIndent.length;
  const templateElements = [];

  const collectTemplateElements = (child) => {
    if (child.type === 'TemplateElement') {
      templateElements.push(child.range);
      return;
    }

    for (const [key, value] of Object.entries(child)) {
      if (key === 'parent') {
        continue;
      }

      if (Array.isArray(value)) {
        for (const nested of value) {
          if (nested && typeof nested === 'object' && typeof nested.type === 'string') {
            collectTemplateElements(nested);
          }
        }
      } else if (value && typeof value === 'object' && typeof value.type === 'string') {
        collectTemplateElements(value);
      }
    }
  };

  collectTemplateElements(node);

  const lines = raw.split(/(\r?\n)/);
  let sourceOffset = range[0];
  let isFirstLine = true;

  for (let index = 0; index < lines.length; index += 2) {
    const line = lines[index];
    const lineOffset = sourceOffset;

    if (!isFirstLine) {
      const leadingWhitespace = /^[\t ]*/.exec(line)?.[0] ?? '';
      const firstContentOffset = lineOffset + leadingWhitespace.length;
      const isTemplateText = templateElements.some(([start, end]) => {
        return firstContentOffset >= start && firstContentOffset < end;
      });

      if (!isTemplateText && line.trim() === '') {
        lines[index] = '';
      } else if (!isTemplateText) {
        const shiftedWhitespace = indentDelta >= 0
          ? `${leadingWhitespace}${' '.repeat(indentDelta)}`
          : leadingWhitespace.slice(0, Math.max(0, leadingWhitespace.length + indentDelta));
        lines[index] = `${shiftedWhitespace}${line.slice(leadingWhitespace.length)}`;
      }
    }

    sourceOffset += line.length;
    if (index + 1 < lines.length) {
      sourceOffset += lines[index + 1].length;
    }
    isFirstLine = false;
  }

  return lines.join('');
};

const getArgumentComments = (sourceCode, start, end) => {
  return sourceCode.getAllComments().filter((comment) => {
    return comment.range[0] >= start && comment.range[1] <= end;
  });
};

const getCallParens = (sourceCode, node) => {
  const calleeEnd = node.typeArguments ?? node.typeParameters ?? node.callee;

  return {
    left: sourceCode.getTokenAfter(calleeEnd, (token) => token.value === '('),
    right: sourceCode.getLastToken(node),
  };
};

const getArgumentRange = (sourceCode, argument, leftParen, rightParen) => {
  let start = argument.range[0];
  let end = argument.range[1];
  let tokenBefore = sourceCode.getTokenBefore(argument);
  let tokenAfter = sourceCode.getTokenAfter(argument);

  while (
    tokenBefore?.value === '('
    && tokenAfter?.value === ')'
    && tokenBefore.range[0] > leftParen.range[0]
    && tokenAfter.range[1] < rightParen.range[1]
  ) {
    start = tokenBefore.range[0];
    end = tokenAfter.range[1];
    tokenBefore = sourceCode.getTokenBefore(tokenBefore);
    tokenAfter = sourceCode.getTokenAfter(tokenAfter);
  }

  return [start, end];
};

const getCalleeRootName = (callee) => {
  if (callee.type === 'Identifier') {
    return callee.name;
  }

  if (callee.type === 'MemberExpression') {
    return getCalleeRootName(callee.object);
  }

  if (callee.type === 'CallExpression') {
    return getCalleeRootName(callee.callee);
  }

  if (callee.type === 'TaggedTemplateExpression') {
    return getCalleeRootName(callee.tag);
  }

  if (callee.type === 'ChainExpression') {
    return getCalleeRootName(callee.expression);
  }

  return null;
};

const isTestFrameworkCallbackCall = (node) => {
  const hasFunctionArgument = node.arguments.some((argument) => {
    return ['ArrowFunctionExpression', 'FunctionExpression'].includes(argument.type);
  });
  if (!hasFunctionArgument) {
    return false;
  }

  return ['describe', 'it', 'test'].includes(getCalleeRootName(node.callee));
};

const getFormattedArguments = (sourceCode, node, leftParen, rightParen, newline) => {
  const callIndent = getLineIndent(sourceCode, leftParen.loc.start.line);
  const argumentIndent = `${callIndent}  `;
  let output = newline;
  const firstArgument = node.arguments[0];
  if (!firstArgument) {
    return `${output}${callIndent}`;
  }

  const leadingComments = getArgumentComments(sourceCode, leftParen.range[1], firstArgument.range[0]);
  for (const comment of leadingComments) {
    output += `${argumentIndent}${shiftBlock(sourceCode, comment, argumentIndent)}${newline}`;
  }

  const argumentRanges = node.arguments.map((argument) => {
    return getArgumentRange(sourceCode, argument, leftParen, rightParen);
  });

  for (let index = 0; index < node.arguments.length; index += 1) {
    const argument = node.arguments[index];
    const range = argumentRanges[index];
    if (!argument || !range) {
      continue;
    }

    const nextRange = argumentRanges[index + 1];
    const gapEnd = nextRange?.[0] ?? rightParen.range[0];
    const comments = getArgumentComments(sourceCode, range[1], gapEnd);
    const trailingComments = comments.filter((comment) => {
      const commentLine = sourceCode.lines[comment.loc.end.line - 1] ?? '';
      const remainder = commentLine.slice(comment.loc.end.column);

      return comment.loc.start.line === sourceCode.getLocFromIndex(range[1] - 1).line
        && remainder.trim() === '';
    });
    const leadingComments = comments.filter((comment) => !trailingComments.includes(comment));

    output += `${argumentIndent}${shiftBlock(sourceCode, argument, argumentIndent, range)},`;
    for (const comment of trailingComments) {
      output += ` ${sourceCode.text.slice(comment.range[0], comment.range[1])}`;
    }
    output += newline;

    for (const comment of leadingComments) {
      output += `${argumentIndent}${shiftBlock(sourceCode, comment, argumentIndent)}${newline}`;
    }
  }

  return `${output}${callIndent}`;
};

export default {
  meta: {
    type: 'layout',
    docs: {
      description: 'Put each argument of a multiline call on its own line.',
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      layout: 'Put each argument on its own line and add a trailing comma.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    const checkCall = (node) => {
      if (node.arguments.length < 2) {
        return;
      }

      const {left, right} = getCallParens(sourceCode, node);
      if (!left || !right) {
        return;
      }

      if (isTestFrameworkCallbackCall(node)) {
        return;
      }

      if (left.loc.start.line === right.loc.start.line) {
        return;
      }

      const newline = sourceCode.text.includes('\r\n') ? '\r\n' : '\n';
      const formattedArguments = getFormattedArguments(sourceCode, node, left, right, newline);
      if (sourceCode.text.slice(left.range[1], right.range[0]) === formattedArguments) {
        return;
      }

      context.report({
        node,
        messageId: 'layout',
        fix(fixer) {
          return fixer.replaceTextRange([left.range[1], right.range[0]], formattedArguments);
        },
      });
    };

    return {
      CallExpression: checkCall,
      NewExpression: checkCall,
    };
  },
};

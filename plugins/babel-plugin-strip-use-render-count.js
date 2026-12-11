

module.exports = function stripDevOnly(api) {
  const { types: t } = api;

const isProduction = () => process.env.NODE_ENV === 'production';

function toVoid(path) {
    path.replaceWith(t.unaryExpression('void', t.numericLiteral(0)));
  }

function isUseRenderCountCall(path) {
    return path.get('callee').isIdentifier({ name: 'useRenderCount' });
  }

function isUseDebugValueCall(path) {
    return path.get('callee').isIdentifier({ name: 'useDebugValue' });
  }

function isConsoleCall(path, methods) {
    const callee = path.get('callee');
    if (!callee.isMemberExpression()) return false;
    const obj = callee.get('object');
    const prop = callee.get('property');
    if (!obj.isIdentifier({ name: 'console' })) return false;
    if (!prop.isIdentifier()) return false;
    return methods.includes(prop.node.name);
  }

function isUseRenderCountImport(path) {
    if (!path.isImportDeclaration()) return false;
    const source = path.node.source.value;
    if (!source.endsWith('useRenderCount') && !source.endsWith('useRenderCount/index')) return false;

    return path.get('specifiers').some(
      (spec) => spec.isImportSpecifier() && spec.node.imported.name === 'useRenderCount',
    );
  }

const isProd = isProduction();
  if (!isProd) {

    return { visitor: {} };
  }

  return {
    visitor: {
      CallExpression(path) {

        if (isUseRenderCountCall(path)) {
          toVoid(path);
          return;
        }

if (isUseDebugValueCall(path)) {
          toVoid(path);
          return;
        }

if (isConsoleCall(path, ['log', 'debug'])) {
          toVoid(path);
          return;
        }
      },

      ImportDeclaration(path) {
        if (!isUseRenderCountImport(path)) return;

        const specifiers = path.get('specifiers');
        const urcSpecifier = specifiers.find(
          (spec) => spec.isImportSpecifier() && spec.node.imported.name === 'useRenderCount',
        );

        if (!urcSpecifier) return;

        if (specifiers.length === 1) {

          path.remove();
        } else {

          urcSpecifier.remove();
        }
      },
    },
  };
};

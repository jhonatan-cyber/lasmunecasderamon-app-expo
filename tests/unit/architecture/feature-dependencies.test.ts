import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const APP_ROOT = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));
const FEATURES_ROOT = join(APP_ROOT, 'features');

interface FeatureDependency {
  file: string;
  line: number;
  sourceFeature: string;
  targetFeature: string;
  specifier: string;
}

function featureFromPath(filePath: string): string | null {
  const featurePath = relative(FEATURES_ROOT, filePath);
  if (
    !featurePath ||
    featurePath === '..' ||
    featurePath.startsWith(`..${sep}`) ||
    isAbsolute(featurePath)
  ) {
    return null;
  }

  return featurePath.split(sep)[0] || null;
}

function featureFromImport(specifier: string, importerPath: string): string | null {
  if (specifier.startsWith('@/features/')) {
    return featureFromPath(resolve(APP_ROOT, specifier.slice('@/'.length)));
  }

  if (!specifier.startsWith('.')) return null;
  return featureFromPath(resolve(dirname(importerPath), specifier));
}

function findCrossFeatureDependencies(
  filePath: string,
  sourceText: string
): FeatureDependency[] {
  const sourceFeature = featureFromPath(filePath);
  if (!sourceFeature) return [];
  const sourceFeatureName: string = sourceFeature;

  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );
  const dependencies: FeatureDependency[] = [];

  function inspectImport(specifier: string, node: ts.Node) {
    const targetFeature = featureFromImport(specifier, filePath);
    if (!targetFeature || targetFeature === sourceFeatureName) return;

    dependencies.push({
      file: relative(APP_ROOT, filePath).split(sep).join('/'),
      line: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
      sourceFeature: sourceFeatureName,
      targetFeature,
      specifier,
    });
  }

  function visit(node: ts.Node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      inspectImport(node.moduleSpecifier.text, node);
    } else if (
      ts.isCallExpression(node) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0]) &&
      ((node.expression.kind === ts.SyntaxKind.ImportKeyword) ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      inspectImport(node.arguments[0].text, node);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return dependencies;
}

function findSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return findSourceFiles(path);
    if (entry.isFile() && /\.tsx?$/.test(entry.name)) return [path];
    return [];
  });
}

function findProjectDependencies(): FeatureDependency[] {
  return findSourceFiles(FEATURES_ROOT).flatMap((filePath) =>
    findCrossFeatureDependencies(filePath, readFileSync(filePath, 'utf8'))
  );
}

function formatDependency(dependency: FeatureDependency): string {
  return `${dependency.file}:${dependency.line} — features/${dependency.sourceFeature} -> features/${dependency.targetFeature} (${dependency.specifier})`;
}

describe('feature dependencies', () => {
  const sourcePath = join(FEATURES_ROOT, 'ventas', 'screens', 'NuevaVentaScreen.tsx');

  it.each([
    'components/barman/bar',
    'components/cajero/administrativo',
  ])('does not restore migrated components under %s', (legacyPath) => {
    expect(existsSync(join(APP_ROOT, legacyPath))).toBe(false);
  });

  it.each([
    ['asistencia-local.tsx', '@/features/asistencia/screens/AsistenciaLocalScreen'],
    ['caja.tsx', '@/features/caja/screens/CajaScreen'],
    ['compras.tsx', '@/features/compras/screens/ComprasScreen'],
    ['ventas.tsx', '@/features/ventas/screens/VentasScreen'],
  ])('imports the feature screen directly from the %s tab', (file, specifier) => {
    const tabPath = join(APP_ROOT, 'app', '(app)', 'cajero', '(tabs)', file);
    const source = readFileSync(tabPath, 'utf8');

    expect(source).toContain(specifier);
    expect(source).not.toContain('@/app/(app)/cajero/');
  });

  it.each([
    '@/features/servicios/screens/ServiciosScreen',
    '@/features/ventas/../../features/servicios/screens/ServiciosScreen',
    '../../servicios/screens/ServiciosScreen',
  ])('detects an import to another feature: %s', (specifier) => {
    const dependencies = findCrossFeatureDependencies(
      sourcePath,
      `import ServiciosScreen from '${specifier}';`
    );

    expect(dependencies).toEqual([
      expect.objectContaining({
        sourceFeature: 'ventas',
        targetFeature: 'servicios',
        specifier,
      }),
    ]);
  });

  it('allows imports within the same feature and from shared layers', () => {
    const dependencies = findCrossFeatureDependencies(
      sourcePath,
      [
        "import ProductCard from '@/features/ventas/components/ProductCard';",
        "import OtraSeccion from '../components/OtraSeccion';",
        "import { AppModal } from '@/components/ui/AppModal';",
        "import { formatCurrency } from '../../../utils/format';",
      ].join('\n')
    );

    expect(dependencies).toEqual([]);
  });

  it('reports all direct dependencies between feature domains', () => {
    const dependencies = findProjectDependencies();
    const report = dependencies.map(formatDependency).join('\n');

    expect(dependencies, report).toEqual([]);
  });
});
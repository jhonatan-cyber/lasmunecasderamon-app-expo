const fs = require('fs');
const path = require('path');

const root = path.resolve(path.join(__dirname, '..'));
const componentsDir = path.join(root, 'components');

function findTsxFiles(dir) {
    let results = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results = results.concat(findTsxFiles(fullPath));
        } else if (entry.name.endsWith('.tsx')) {
            results.push(fullPath);
        }
    }
    return results;
}

const interactiveStylesToFix = {

    'PremiumCalendar.tsx': ['dayInner', 'legendItem'],

    'ProfileThemePicker.tsx': ['swatch'],

    'CalendarFilter.tsx': ['todayCell'],

    'DateRangeFilterModal.tsx': ['todayCell', 'edgeCell'],

    'ErrorState.tsx': ['inlineRetry'],

    'BaucherFoto.tsx': ['cerrar', 'reintentar'],

    'EventItemCard.tsx': ['eventItem'],

    'SelectedEventsModal.tsx': ['eventItem'],

    'TransferCard.tsx': ['card'],

    'SolicitudCard.tsx': ['card'],

    'PaymentMethodSelect.tsx': ['card'],

    'PremiumLiquidationCard.tsx': ['card'],

    'ColacionesScreen.tsx': ['mlCard'],

    'ConfiguracionAsistenciaScreen.tsx': ['card'],

    'PropinasScreen.tsx': ['card'],

    'NotificationBanner.tsx': ['card'],

    'TransferDetailModal.tsx': ['quantityCard'],

    'VentaDetailModal.tsx': ['infoCard'],

    'AnticipoDetailModal.tsx': ['infoCard'],

    'SolicitarAnticipoModal.tsx': ['disponibleCard'],

    'ContainerReturnPanel.tsx': ['resultCard'],

    'ServiceDetailModal.tsx': ['gridItem'],

    'AsistenciaDetailModal.tsx': ['recordCard'],

    'CollapsibleSection.tsx': ['container'],

    'SelectedEventsBar.tsx': ['bar'],

    'StaffCallOverlay.tsx': ['iconBox'],

    'AttendanceCodeDisplay.tsx': ['iconCircle'],

    'MovementDetailModal.tsx': ['iconWrap'],

'CajaModales.tsx': ['infoBox'],

'PersonalQRNoCodeView.tsx': ['iconCircle'],

'ColacionWorkerModal.tsx': ['card'],

    'EmployeeListError.tsx': ['container'],

    'EventDetailModal.tsx': ['detailCard'],

    'RegistroAsistenciaModal.tsx': ['iconCircle'],

'OnboardingTour.tsx': ['iconContainer'],

};

const allFiles = findTsxFiles(componentsDir);
let totalFilesModified = 0;
let totalChanges = 0;

for (const [fileName, stylesToFix] of Object.entries(interactiveStylesToFix)) {
    if (stylesToFix.length === 0) continue;

const filePath = allFiles.find(f => f.endsWith(fileName));
    if (!filePath) {
        console.log(`✗ Not found: ${fileName}`);
        continue;
    }

    let content = fs.readFileSync(filePath, 'utf-8');
    const relPath = path.relative(root, filePath);

    if (!content.match(/borderRadius\s*:\s*\d+/)) {
        console.log(`⊘ No hardcoded borderRadius: ${relPath}`);
        continue;
    }

    let changed = false;
    let changes = 0;

for (const styleName of stylesToFix) {

        const regex = new RegExp(
            `(\\b${styleName}\\s*:\\s*\\{)([\\s\\S]*?)(borderRadius\\s*:\\s*)\\d+([^}\\n]*\\})`,
            'g'
        );

        const newContent = content.replace(regex, (match, p1, p2, p3, p4) => {

            if (p2.includes('BorderRadius.full')) return match;
            changed = true;
            changes++;
            return `${p1}${p2}${p3}BorderRadius.full${p4}`;
        });

        if (newContent !== content) {
            content = newContent;
        }
    }

    if (changed) {

        const hasBorderRadiusImport = /import\s+{[^}]*BorderRadius[^}]*}\s+from\s+['"]@\/constants\/spacing['"]/.test(content);
        if (!hasBorderRadiusImport && content.includes('BorderRadius.full')) {
            const spacingImportMatch = content.match(/import\s+{([^}]+)}\s+from\s+['"]@\/constants\/spacing['"]/);
            if (spacingImportMatch) {
                const imports = spacingImportMatch[1];
                if (!imports.includes('BorderRadius')) {
                    content = content.replace(
                        /import\s+{([^}]+)}\s+from\s+['"]@\/constants\/spacing['"]/,
                        (match, inner) => {
                            const trimmed = inner.trim();
                            return `import { ${trimmed}, BorderRadius } from '@/constants/spacing'`;
                        }
                    );
                }
            } else {

                const firstImportMatch = content.match(/(import\s+.*from\s+['"].*['"];\s*\n)/);
                if (firstImportMatch) {
                    content = content.replace(
                        /(import\s+.*from\s+['"].*['"];\s*\n)/,
                        `$1import { BorderRadius } from '@/constants/spacing';\n`
                    );
                }
            }
        }

        fs.writeFileSync(filePath, content, 'utf-8');
        totalFilesModified++;
        totalChanges += changes;
        console.log(`✓ ${relPath}: ${changes} changes (${stylesToFix.join(', ')})`);
    } else {
        console.log(`⊘ No changes needed: ${relPath}`);
    }
}

console.log(`\nTotal: ${totalChanges} changes in ${totalFilesModified} files`);

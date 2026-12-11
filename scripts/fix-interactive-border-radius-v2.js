const fs = require('fs');
const path = require('path');

const root = path.resolve(path.join(__dirname, '..'));

const fixes = [

    { file: 'features/administracion/components/EventItemCard.tsx', styles: ['eventItem', 'iconBox'] },

    { file: 'features/solicitudes/components/SolicitudCard.tsx', styles: ['iconBox'] },

    { file: 'features/ventas/components/ventas/VentaDetailModal.tsx', styles: ['clienteCard'] },

    { file: 'features/colaciones/components/ColacionWorkerModal.tsx', styles: ['card'] },

    { file: 'features/anticipos/components/AnticipoDetailModal.tsx', styles: ['infoCard'] },

    { file: 'features/asistencia/screens/ConfiguracionAsistenciaScreen.tsx', styles: ['card'] },

    { file: 'features/resumen/components/SelectedEventsBar.tsx', styles: ['bar'] },

    { file: 'features/resumen/components/SelectedEventsModal.tsx', styles: ['eventItem', 'eventIcon'] },

    { file: 'components/shared/BaucherFoto.tsx', styles: ['visor'] },

    { file: 'components/shared/PremiumLiquidationCard.tsx', styles: ['card'] },

    { file: 'components/ui/NotificationBanner.tsx', styles: ['card', 'iconCircle'] },

    { file: 'components/shared/StaffCallOverlay.tsx', styles: ['iconBox'] },

    { file: 'components/ui/OnboardingTour.tsx', styles: ['iconContainer'] },

    { file: 'components/ui/PremiumTabBar.tsx', styles: ['iconSlot', 'iconSlotCompact'] },

    { file: 'features/asistencia/components/AttendanceCodeDisplay.tsx', styles: ['iconCircle'] },

    { file: 'features/bar/components/TransferCard.tsx', styles: ['iconWrapper'] },

    { file: 'features/bar/components/TransferDetailModal.tsx', styles: ['quantityCard'] },

    { file: 'features/caja/components/CajaModales.tsx', styles: ['infoBox'] },

    { file: 'components/cajero/forms/PaymentMethodSelect.tsx', styles: ['card'] },

    { file: 'features/ventas/components/nueva-venta/CollapsibleSection.tsx', styles: ['container'] },

    { file: 'components/cajero/personal/PersonalQRNoCodeView.tsx', styles: ['iconCircle'] },

    { file: 'components/shared/EmployeeListError.tsx', styles: ['container'] },

    { file: 'components/shared/EventDetailModal.tsx', styles: ['detailCard', 'detailIconBox'] },

    { file: 'components/shared/RegistroAsistenciaModal.tsx', styles: ['iconCircle', 'qrIconCircle'] },

    { file: 'features/anticipos/components/SolicitarAnticipoModal.tsx', styles: ['disponibleCard'] },

    { file: 'features/asistencia/components/AsistenciaDetailModal.tsx', styles: ['card'] },

    { file: 'features/servicios/components/anfitriona/ServiceDetailModal.tsx', styles: ['comisionBox', 'miComisionBox'] },

    { file: 'features/bar/components/ContainerReturnPanel.tsx', styles: ['resultCard'] },

];

let totalFilesModified = 0;
let totalChanges = 0;

for (const { file, styles } of fixes) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath)) {
        console.log(`✗ Not found: ${file}`);
        continue;
    }

    let content = fs.readFileSync(filePath, 'utf-8');
    let changed = false;
    let changes = 0;

    for (const styleName of styles) {

const multiLineRegex = new RegExp(
            `(\\b${styleName}\\s*:\\s*\\{[^}]*?\\n[^}]*?borderRadius\\s*:\\s*)\\d+`,
            'g'
        );

        let match;
        while ((match = multiLineRegex.exec(content)) !== null) {
            const oldText = match[0];
            const newText = match[1] + 'BorderRadius.full';
            content = content.replace(oldText, newText);
            changed = true;
            changes++;
        }

const singleLineRegex = new RegExp(
            `(\\b${styleName}\\s*:\\s*\\{[^}]*?)borderRadius\\s*:\\s*\\d+([^}]*\\})`,
            'g'
        );

        while ((match = singleLineRegex.exec(content)) !== null) {
            const oldText = match[0];
            const newText = match[1] + 'borderRadius: BorderRadius.full' + match[2];
            content = content.replace(oldText, newText);
            changed = true;
            changes++;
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
        console.log(`✓ ${file}: ${changes} changes (${styles.join(', ')})`);
    } else {
        console.log(`⊘ No changes: ${file} (${styles.join(', ')})`);
    }
}

console.log(`\nTotal: ${totalChanges} changes in ${totalFilesModified} files`);

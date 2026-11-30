import { expect, test, type Page } from './fixtures';

type Role = 'cajero' | 'garzon' | 'anfitriona' | 'barman';

const todayKey = new Date().toDateString();

const users: Record<Role, Record<string, unknown>> = {
    cajero: {
        id: '1',
        name: 'Carla',
        lastName: 'Caja',
        email: 'carla@lasmunecasderamon.com',
        role: 'cajero',
        foto: '',
        username: 'carla.caja',
    },
    garzon: {
        id: '2',
        name: 'Gaston',
        lastName: 'Garzon',
        email: 'gaston@lasmunecasderamon.com',
        role: 'garzon',
        foto: '',
        username: 'gaston.garzon',
    },
    anfitriona: {
        id: '3',
        name: 'Ana',
        lastName: 'Fitriona',
        email: 'ana@lasmunecasderamon.com',
        role: 'anfitriona',
        foto: '',
        username: 'ana.fitriona',
    },
    barman: {
        id: '4',
        name: 'Persona',
        lastName: 'Bar',
        role: 'barman',
        foto: '',
        username: 'prueba.bar',
    },
};

async function bootstrapRoleSession(page: Page, role: Role) {
    const user = { ...users[role], hasCompletedOnboarding: true };

    await page.route('**/api/**', async (route) => {
        const url = new URL(route.request().url());
        const path = url.pathname.replace('/api', '');

        const json = (() => {
            switch (path) {
                case '/auth/me':
                    return { success: true, data: { user } };
                case '/configurations':
                    return { success: true, data: { sistema: { mostrar_menu_servicios: true } } };
                case '/cash-register/stats':
                    return { success: true, data: { ventas: 4, cuentas: 2, servicios: 3, caja: 1 } };
                case '/service-requests/pending-count':
                    return { success: true, data: { count: 2, serviciosCount: 1, pedidosCount: 1 } };
                case '/users/status':
                    return { success: true, data: { status: 1, estado_servicio: 1, user: { id: '1', nick: 'test', name: 'Test', role: 'cajero', foto: '' } } };
                case '/events/user':
                    return { success: true, data: [] };
                case '/events/stats':
                    return {
                        success: true,
                        data: {
                            weeklyIncome: [
                                { day: '2026-03-09', total: 3000 },
                                { day: '2026-03-10', total: 3000 },
                                { day: '2026-03-11', total: 3000 },
                                { day: '2026-03-12', total: 3000 },
                                { day: '2026-03-13', total: 3000 },
                                { day: '2026-03-14', total: 3000 },
                                { day: '2026-03-15', total: 3000 },
                                { day: '2026-03-16', total: 4000 },
                                { day: '2026-03-17', total: 4000 },
                                { day: '2026-03-18', total: 4000 },
                                { day: '2026-03-19', total: 4000 },
                                { day: '2026-03-20', total: 4000 },
                                { day: '2026-03-21', total: 5000 },
                                { day: '2026-03-22', total: 5000 },
                            ],
                            badges: [],
                            totalEarnings: 30000,
                            svcCount: 2,
                        },
                    };
                case '/cashregister/status':
                    return { success: true, data: { hasOpenCaja: true } };
                case '/categories':
                    return {
                        success: true,
                        data: [
                            { id: '10', name: 'Bebidas', description: 'Tragos', status: 1, total_products: 4, display_order: 1 },
                        ],
                    };
                case '/services/user':
                    return { success: true, data: [] };
                default:
                    if (path.startsWith('/sales')) {
                        return { success: true, data: [] };
                    }

                    return { success: true, data: [] };
            }
        })();

        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(json),
        });
    });

    await page.addInitScript(
        ({ seededUser, seededTodayKey }) => {
            window.localStorage.setItem('token', 'e2e-token');
            window.localStorage.setItem('user', JSON.stringify(seededUser));
            window.localStorage.setItem('biometricEnabled', 'false');
            window.localStorage.setItem('asistenciaModalShown', seededTodayKey);
        },
        { seededUser: user, seededTodayKey: todayKey },
    );
}

test('login route renders the auth shell', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByLabel('Nick')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Contraseña' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible();
});

test('root route resolves without a 404 shell', async ({ page }) => {
    await page.goto('/');

    await expect(page).not.toHaveTitle(/404/i);
    await expect(page.locator('body')).not.toContainText(/not found/i);
});

test('root redirects cajero users to the cashier dashboard', async ({ page }) => {
    await bootstrapRoleSession(page, 'cajero');

    await page.goto('/');

    await expect(page).toHaveURL(/cajero/);
    await expect(page.locator('body')).toContainText('VENTAS');
    await expect(page.locator('body')).toContainText('SERVICIOS');
    // ANALÍTICAS solo es visible para administradores (oculta para cajero sin rol admin)
    await expect(page.locator('body')).toContainText('PEDIDOS');
});

test('root redirects garzon users to the waiter dashboard', async ({ page }) => {
    await bootstrapRoleSession(page, 'garzon');

    await page.goto('/');

    await expect(page).toHaveURL(/garzon/);
    await expect(page.locator('body')).toContainText('PEDIDOS');
    await expect(page.locator('body')).toContainText('SERVICIOS');
    await expect(page.locator('body')).toContainText('ENTRADAS');
    await expect(page.locator('body')).not.toContainText('COVERS');
});

test('la tarjeta RESUMEN del garzon abre su propia vista', async ({ page }) => {
    await bootstrapRoleSession(page, 'garzon');

    await page.goto('/');
    await expect(page.locator('body')).toContainText('RESUMEN');

    await page.getByText('RESUMEN').click();

    await expect(page).toHaveURL(/garzon\/resumen/);
    await expect(page.locator('body')).toContainText('Total a cobrar');
    await expect(page.locator('body')).toContainText('calendario');

    const back = page.getByRole('button', { name: 'Volver atrás' });
    const title = page.getByText('Resumen', { exact: true });
    await expect(back).toBeVisible();
    const backBox = await back.boundingBox();
    const titleBox = await title.boundingBox();
    expect(backBox!.x).toBeGreaterThan(titleBox!.x + titleBox!.width);
    await back.click();
    await expect(page).not.toHaveURL(/\/resumen/);
    await expect(page.getByText('RESUMEN', { exact: true })).toBeVisible();
});

for (const role of ['garzon', 'anfitriona', 'barman'] as const) {
    test(`Atrás de Resumen sin historial vuelve al inicio de ${role}`, async ({ page }) => {
        await bootstrapRoleSession(page, role);
        const navigationErrors: string[] = [];
        page.on('console', (message) => {
            if (message.text().includes('GO_BACK')) navigationErrors.push(message.text());
        });

        await page.goto(`/${role}/resumen`);
        await page.getByRole('button', { name: 'Volver atrás' }).click();

        await expect(page).toHaveURL(new RegExp(`/${role}/?$`));
        await expect(page.getByText('RESUMEN', { exact: true })).toBeVisible();
        expect(navigationErrors).toEqual([]);
    });
}

test('Atrás funciona al recargar Resumen después de entrar desde inicio', async ({ page }) => {
    await bootstrapRoleSession(page, 'garzon');
    await page.goto('/garzon');
    await page.getByText('RESUMEN', { exact: true }).click();
    await expect(page).toHaveURL(/garzon\/resumen/);
    await page.reload();
    await page.getByRole('button', { name: 'Volver atrás' }).click();

    await expect(page).toHaveURL(/\/garzon\/?$/);
    await expect(page.getByText('RESUMEN', { exact: true })).toBeVisible();
});

test('root redirects anfitriona users to the hostess dashboard', async ({ page }) => {
    await bootstrapRoleSession(page, 'anfitriona');

    await page.goto('/');

    await expect(page).toHaveURL(/anfitriona/);
    await expect(page.locator('body')).toContainText('Ingresos semanales');
    await expect(page.locator('body')).toContainText('$30.000');
    await expect(page.locator('body')).toContainText(/\+42[,.]9%/);
    await expect(page.locator('body')).toContainText('SOLICITAR SERVICIO');
    await expect(page.getByText('SOLICITAR SERVICIO', { exact: true }).locator('..'))
        .toHaveCSS('border-top-width', '2px');
    await expect(page.getByText('Analíticas', { exact: true })).toHaveCount(0);
    await expect(page.locator('body')).toContainText('RESUMEN');
});

test('anfitriona summary shows real sales commissions instead of tips', async ({ page }) => {
    await bootstrapRoleSession(page, 'anfitriona');
    await page.route('**/api/commissions/user**', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                success: true,
                data: [
                    { id: 1, tipo: 'venta', estado: 1, comision: 1200 },
                    { id: 2, tipo: 'venta', estado: 2, monto: 800 },
                    { id: 3, tipo: 'venta', estado: 0, comision: 500 },
                    { id: 4, tipo: 'servicio', estado: 2, comision: 3000 },
                ],
            }),
        });
    });

    await page.goto('/anfitriona/resumen');

    await expect(page.getByText('Comisiones de ventas', { exact: true })).toBeVisible();
    await expect(page.getByText('$2.000', { exact: true })).toBeVisible();
    await expect(page.getByText('Propinas', { exact: true })).toHaveCount(0);
});

test('cajero sales screen renders its critical module shell', async ({ page }) => {
    await bootstrapRoleSession(page, 'cajero');

    await page.goto('/cajero/ventas');

    await expect(page.locator('body')).toContainText(/ventas/i);
    await expect(page.locator('body')).toContainText(/historial|proceso/i);
});

test('garzon orders screen renders categories', async ({ page }) => {
    await bootstrapRoleSession(page, 'garzon');

    await page.goto('/garzon/pedidos');

    await expect(page.locator('body')).toContainText(/categor/i);
    await expect(page.locator('body')).toContainText('Bebidas');
});

test('cajero home opens the analytics screen with real KPIs and charts', async ({ page }) => {
    await bootstrapRoleSession(page, 'cajero');

    // Se registra DESPUÉS del mock global de bootstrap: Playwright da
    // prioridad a la última ruta registrada para la misma URL.
    await page.route('**/api/stats/**', async (route) => {
        const isSummary = new URL(route.request().url()).pathname.endsWith('/dashboard-summary');
        const json = isSummary
            ? {
                  success: true,
                  data: { totalACobrar: 13500, totalServicios: 5, totalComisiones: 3, totalPropinas: 7 },
              }
            : {
                  success: true,
                  data: {
                      startDate: '2026-09-21',
                      endDate: '2026-09-27',
                      data: [
                          { dia_semana: 'Monday', dia_espanol: 'Lunes', orden: 1, total: 5200, cantidad: 3 },
                          { dia_semana: 'Tuesday', dia_espanol: 'Martes', orden: 2, total: 4800, cantidad: 2 },
                      ],
                      summary: { totalVentas: 10000, promedioDiario: 5000 },
                  },
              };
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(json),
        });
    });

    await page.goto('/cajero/analytics');

    await expect(page).toHaveURL(/analytics/);
    await expect(page.locator('body')).toContainText('Ventas Semanales');
    await expect(page.locator('body')).toContainText('Distribución');
    await expect(page.locator('body')).toContainText('A cobrar');
    await expect(page.locator('body')).toContainText('$13.500');
    await expect(page.locator('body')).toContainText('Lunes');
});

test('anfitriona services screen renders its payout summary', async ({ page }) => {
    await bootstrapRoleSession(page, 'anfitriona');

    await page.goto('/anfitriona');
    const serviciosTab = page.getByRole('tab', { name: 'Servicios' });
    await expect(serviciosTab).toBeVisible();
    await serviciosTab.click();

    await expect(page).toHaveURL(/anfitriona\/servicios/);
    await expect(page.locator('body')).toContainText(/servicios/i);
    await expect(page.locator('body')).toContainText(/comisiones de servicios finalizados/i);
});

import { expect, test, type Page } from './fixtures';

const todayKey = new Date().toDateString();

type Role = 'garzon' | 'barman';

function usuario(role: Role) {
    return {
        id: role === 'garzon' ? 'g1' : 'b1',
        name: role === 'garzon' ? 'Gaston' : 'Damián',
        lastName: role === 'garzon' ? 'Garzón' : 'Barman',
        role,
        foto: '',
        username: role,
        nick: role === 'garzon' ? 'Gaston' : 'Damo',
        hasCompletedOnboarding: true,
    };
}

async function bootstrapSession(page: Page, role: Role, onCreate: (payload: Record<string, unknown>) => void) {
    const user = usuario(role);

    await page.route('**/api/**', async (route) => {
        const url = new URL(route.request().url());
        const path = url.pathname.replace('/api', '');
        const method = route.request().method();

        if (path === '/service-requests' && method === 'POST') {
            const payload = route.request().postDataJSON() as Record<string, unknown>;
            onCreate(payload);
            if (payload.metodo_pago === 'transferencia' && !payload.baucher_foto) {
                return route.fulfill({
                    status: 400,
                    contentType: 'application/json',
                    body: JSON.stringify({ success: false, message: 'El pago con transferencia necesita la foto del baucher' }),
                });
            }
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ success: true, data: { id: 'solicitud-e2e' } }),
            });
        }

        const responses: Record<string, unknown> = {
            '/auth/me': { success: true, data: { user } },
            '/users/status': {
                success: true,
                data: { status: 1, estado_servicio: 1, user: { id: user.id, nick: user.nick, name: user.name, role, foto: '' } },
            },
            '/rooms': {
                success: true,
                data: [{ id_habitacion: 'room-e2e', nombre: 'VIP E2E', precio: 30000, tiempo: 60, estado: 1, comision_anfitriona: 0 }],
            },
            '/users': {
                success: true,
                data: [{ id: 73, id_usuario: 73, nick: 'AnaE2E', nombre: 'Ana E2E', estado_servicio: 0 }],
            },
            '/clients': { success: true, data: [] },
            '/service-requests/pending-count': { success: true, data: { count: 0, serviciosCount: 0, pedidosCount: 0 } },
            '/cashregister/status': { success: true, data: { hasOpenCaja: true } },
            '/cash-register/stats': { success: true, data: { ventas: 0, cuentas: 0, servicios: 0, caja: 0 } },
            '/events/user': { success: true, data: [] },
            '/events/stats': { success: true, data: { weeklyIncome: [], badges: [], totalEarnings: 0, svcCount: 0 } },
        };

        const response = responses[path] ?? { success: true, data: [] };
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(response),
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

for (const role of ['garzon', 'barman'] as const) {
    test(`${role} envía una solicitud de servicio con comprobante de transferencia`, async ({ page }) => {
        let payloadEnviado: Record<string, unknown> | undefined;
        await bootstrapSession(page, role, payload => {
            payloadEnviado = payload;
        });

        await page.goto(role === 'garzon' ? '/garzon/servicios' : '/barman/solicitar-servicio');

        await page.getByRole('button', { name: 'Seleccionar habitación' }).click();
        await page.getByRole('button', { name: 'VIP E2E, LIBRE' }).click();
        await page.getByRole('button', { name: 'Seleccionar anfitrionas' }).click();
        await page.getByRole('button', { name: 'AnaE2E', exact: true }).click();
        await page.getByRole('button', { name: 'Listo' }).click();
        await page.getByPlaceholder('0').fill('20000');

        const fileChooserPromise = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Pagar con transferencia' }).click();
        const fileChooser = await fileChooserPromise;
        await fileChooser.setFiles({
            name: 'baucher.png',
            mimeType: 'image/png',
            buffer: Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lAAAAABJRU5ErkJggg==',
                'base64',
            ),
        });
        await expect(page.getByText(/Baucher adjunto/)).toBeVisible();

        const requestSent = page.waitForRequest(request =>
            request.url().includes('/api/service-requests') && request.method() === 'POST',
        );
        await page.getByRole('button', { name: 'Solicitar servicio' }).click();
        await requestSent;

        expect(payloadEnviado).toEqual(expect.objectContaining({
            habitacion_id: 'room-e2e',
            usuarios: [73],
            metodo_pago: 'transferencia',
            baucher_foto: expect.stringMatching(/^data:image\//),
            precio_servicio: 20000,
        }));
    });
}
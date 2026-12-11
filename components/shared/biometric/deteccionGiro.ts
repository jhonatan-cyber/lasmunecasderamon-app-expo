

export type FaseCaptura = 'front' | 'turn-left' | 'turn-right';

export interface MedicionGiro {

    disponible: boolean;

    rostro: boolean;

    yaw: number | null;

    fallo?: boolean;
}

export const UMBRAL_FRONTAL = 12;
export const UMBRAL_PERFIL = 25;

export const LADOS: Record<FaseCaptura, string> = {
    front: 'frente',
    'turn-left': 'izquierda',
    'turn-right': 'derecha',
};

export function giroSuficiente(fase: FaseCaptura, yaw: number | null): boolean {
    if (yaw === null || !Number.isFinite(yaw)) return false;
    const valor = Math.abs(yaw);
    return fase === 'front' ? valor <= UMBRAL_FRONTAL : valor >= UMBRAL_PERFIL;
}

export function progresoGiro(fase: FaseCaptura, yaw: number | null): number {
    if (yaw === null || !Number.isFinite(yaw)) return 0;
    const valor = Math.abs(yaw);
    if (fase === 'front') return Math.max(0, Math.min(1, 1 - valor / UMBRAL_FRONTAL));
    return Math.min(1, valor / UMBRAL_PERFIL);
}

interface DetectorFacial {
    initialize(options?: Record<string, unknown>): Promise<void>;
    detectFaces(uri: string): Promise<
        { success?: boolean; faces?: { headEulerAngleY?: number | null }[] } | undefined
    >;
}

const OPCIONES_DETECTOR = {
    performanceMode: 'fast',
    landmarkMode: false,
    contourMode: false,
    classificationMode: false,
    minFaceSize: 0.2,
    isTrackingEnabled: false,
} as const;

let detector: DetectorFacial | null = null;
let detectorCargado = false;
let inicializacion: Promise<boolean> | null = null;

function cargarDetector(): DetectorFacial | null {
    if (detectorCargado) return detector;
    detectorCargado = true;
    try {

// eslint-disable-next-line @typescript-eslint/no-require-imports
        const mod = require('@infinitered/react-native-mlkit-face-detection') as {
            RNMLKitFaceDetector: new (opciones?: Record<string, unknown>) => DetectorFacial;
        };
        detector = new mod.RNMLKitFaceDetector(OPCIONES_DETECTOR);
    } catch {
        detector = null;
    }
    return detector;
}

export function detectorFacialDisponible(): boolean {
    return cargarDetector() !== null;
}

async function detectorListo(): Promise<DetectorFacial | null> {
    const actual = cargarDetector();
    if (!actual) return null;
    if (!inicializacion) {
        inicializacion = actual
            .initialize(OPCIONES_DETECTOR)
            .then(() => true)
            .catch(() => false);
    }
    const ok = await inicializacion;
    return ok ? actual : null;
}

export async function medirGiroDesdeFoto(uri: string): Promise<MedicionGiro> {
    const listo = await detectorListo();
    if (!listo) return { disponible: false, rostro: false, yaw: null, fallo: true };

    try {
        const resultado = await listo.detectFaces(uri);
        if (!resultado || resultado.success === false) {
            return { disponible: true, rostro: false, yaw: null, fallo: true };
        }
        const cara = resultado.faces?.[0];
        if (!cara) return { disponible: true, rostro: false, yaw: null };
        const yaw = typeof cara.headEulerAngleY === 'number' ? cara.headEulerAngleY : null;
        return { disponible: true, rostro: true, yaw, fallo: yaw === null };
    } catch {
        return { disponible: true, rostro: false, yaw: null, fallo: true };
    }
}

export function reiniciarDetectorParaPruebas(): void {
    detector = null;
    detectorCargado = false;
    inicializacion = null;
}

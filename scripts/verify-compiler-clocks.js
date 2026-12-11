#!/usr/bin/env node

const path = require('path');
const fs = require('fs');
const babel = require('@babel/core');

const RAIZ = path.resolve(path.dirname(require.main.filename), '..');
const ARG_RELOJ = 'now';

const RELOJES = [
  {
    archivo: 'features/servicios/components/cajero/ServiceCard.tsx',
    helper: 'tiempoServicio',
    resultado: 'tiempo',
    hook: 'useServerNowTick',
  },
  {
    archivo: 'features/servicios/components/cajero/ServiceDetailModal.tsx',
    helper: 'tiempoServicio',
    resultado: 'tiempo',
    hook: 'useServerNowTick',
  },
  {
    archivo: 'features/ventas/components/ventas/TimerPill.tsx',
    helper: 'calculateRemainingTime',
    resultado: 'remaining',
    hook: 'useServerNowTick',
  },
];

function compilar(archivo) {
  return babel.transformFileSync(archivo, {
    presets: [['babel-preset-expo', { jsxRuntime: 'automatic' }]],
    plugins: [['babel-plugin-react-compiler']],
    filename: archivo,
    babelrc: false,
    configFile: false,
    envName: 'production',
  }).code;
}

function argumentosDeLaLlamada(codigo, desde) {
  let nivel = 0;
  let i = desde;
  for (; i < codigo.length; i++) {
    const c = codigo[i];
    if (c === '(' || c === '[' || c === '{') nivel++;
    else if (c === ')' || c === ']' || c === '}') {
      if (nivel === 0) break;
      nivel--;
    }
  }
  return codigo.slice(desde, i);
}

function condicionDeCache(codigo, posicionLlamada) {
  const corte = codigo.lastIndexOf('if($[', posicionLlamada);
  if (corte === -1) return null;
  return codigo.slice(corte, posicionLlamada);
}

function condicionDeCachePosterior(codigo, desde) {
  const inicio = codigo.indexOf('if($[', desde);
  if (inicio === -1) return null;
  const fin = codigo.indexOf('){', inicio);
  if (fin === -1) return null;
  return codigo.slice(inicio, fin);
}

function revisarHookReloj() {
  const archivo = 'hooks/useServerNowTick.ts';
  const ruta = path.join(RAIZ, archivo);
  const fallos = [];

  if (!fs.existsSync(ruta)) {
    return { nombre: archivo, fallos: ['no existe el hook compartido del reloj'] };
  }

  const fuente = fs.readFileSync(ruta, 'utf8');
  if (!fuente.includes('setInterval')) fallos.push('no actualiza el reloj con `setInterval`');
  if (!fuente.includes('clearInterval')) fallos.push('no limpia el intervalo al desmontarse');

  return { nombre: archivo, fallos };
}

function revisar({ archivo, helper, resultado, hook }) {
  const ruta = path.isAbsolute(archivo) ? archivo : path.join(RAIZ, archivo);
  const nombre = path.relative(RAIZ, ruta);
  const fallos = [];

  if (!fs.existsSync(ruta)) {
    return { nombre, fallos: ['no existe el archivo configurado para este reloj'] };
  }
  const fuente = fs.readFileSync(ruta, 'utf8');
  if (hook && !fuente.includes(hook)) fallos.push(`no usa el hook compartido \`${hook}\``);

  let codigo;
  try {
    codigo = compilar(ruta);
  } catch (error) {
    return { nombre, fallos: [`no compila con React Compiler: ${error.message}`] };
  }

  const aguja = `${helper})(`;
  let desde = 0;
  let llamadas = 0;

  for (;;) {
    const posicion = codigo.indexOf(aguja, desde);
    if (posicion === -1) break;
    llamadas++;
    desde = posicion + aguja.length;

    const argumentos = argumentosDeLaLlamada(codigo, desde);
    const pasaElReloj = new RegExp(`(^|,)\\s*${ARG_RELOJ}\\s*$`).test(argumentos.trim());
    if (!pasaElReloj) {
      fallos.push(
        `la llamada ${helper}(${argumentos.replace(/\s+/g, ' ')}) no recibe \`${ARG_RELOJ}\` ` +
          'como último argumento: React Compiler va a cachear el tiempo y el reloj se congela',
      );
      continue;
    }

    const condicion = condicionDeCache(codigo, posicion);
    const condicionResultado = condicion === null
      ? condicionDeCachePosterior(codigo, desde)
      : null;
    const cacheInvalidaPorReloj = condicion !== null
      ? new RegExp(`!==\\s*${ARG_RELOJ}\\b`).test(condicion)
      : resultado && condicionResultado
        ? new RegExp(`!==\\s*${resultado}\\b`).test(condicionResultado)
        : false;
    if (!cacheInvalidaPorReloj) {
      fallos.push(
        `la caché no se invalida con \`${ARG_RELOJ}\` ni con el resultado de ${helper}(...)`,
      );
    }
  }

  if (llamadas === 0) {
    fallos.push(`no se encontró ninguna llamada a ${helper} en el bundle compilado`);
  }

  return { nombre, fallos };
}

function leerCasos() {
  const casos = process.argv.slice(2);
  if (casos.length === 0) return RELOJES;
  return casos.map((caso) => {
    const [archivo, helper] = caso.split(':');
    if (!archivo || !helper) {
      console.error(`Caso inválido "${caso}". Formato esperado: archivo:helper`);
      process.exit(2);
    }
    return { archivo, helper };
  });
}

const resultados = [revisarHookReloj(), ...leerCasos().map(revisar)];
const conFallos = resultados.filter((r) => r.fallos.length > 0);

for (const { nombre, fallos } of resultados) {
  if (fallos.length === 0) {
    console.log(`ok   ${nombre}`);
    continue;
  }
  console.error(`FALLA ${nombre}`);
  for (const fallo of fallos) console.error(`      - ${fallo}`);
}

if (conFallos.length > 0) {
  console.error(
    `\n${conFallos.length} reloj(es) con problemas. El tiempo debe entrar como argumento ` +
      `(\`${ARG_RELOJ}\`) para que React Compiler no lo cachee.`,
  );
  process.exit(1);
}

console.log(`\n${resultados.length} reloj(es) verificados.`);

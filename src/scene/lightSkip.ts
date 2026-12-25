import { ShaderChunk } from 'three';

/**
 * Lampy liczą połysk i kolor tylko tam, gdzie świecą (0.6.24). Three.js liczy każdy reflektor dla każdego piksela,
 * także poza jego stożkiem, gdzie dodaje zero. Obraz jest ten sam, a karta ma mniej pracy.
 * Musi się wczytać przed pierwszym materiałem.
 */
const CALL = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
export function skipDarkLights(chunk: string): string {
  // Tylko lampy punktowe i reflektory: światło kierunkowe pada wszędzie.
  const end = chunk.search(/#if \( NUM_(SUN|DIR)_LIGHTS > 0 \)/);
  return end < 0 ? chunk : chunk.slice(0, end).replaceAll(CALL, `if ( directLight.visible ) { ${CALL} }`) + chunk.slice(end);
}
ShaderChunk.lights_fragment_begin = skipDarkLights(ShaderChunk.lights_fragment_begin);

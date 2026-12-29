// Conserva los índices reales, incluso si hay huecos entre los integrantes.
// Cada juego aporta su propia forma de calcular el multiplicador.
export function perfilDefensivo<T, K extends string>(
  equipo: T[],
  ataques: readonly K[],
  multiplicador: (miembro: T, ataque: K) => number | null,
) {
  const perfil: Record<string, { weak: number; resist: number; immune: number; maxMult: number }> = {};
  const weakMemberIdx: Record<string, number[]> = {};
  const resistMemberIdx: Record<string, number[]> = {};
  const respuestas: Record<string, number[]> = {};
  for (const tipo of ataques) {
    let immune = 0;
    let maxMult = 0;
    equipo.forEach((miembro, indice) => {
      const valor = multiplicador(miembro, tipo);
      if (valor === null) return;
      if (valor <= 0.5) (respuestas[tipo] ??= []).push(indice);
      if (valor === 0) immune++;
      else if (valor > 1) {
        (weakMemberIdx[tipo] ??= []).push(indice);
        maxMult = Math.max(maxMult, valor);
      } else if (valor <= 0.5) {
        (resistMemberIdx[tipo] ??= []).push(indice);
      }
    });
    perfil[tipo] = {
      weak: weakMemberIdx[tipo]?.length ?? 0,
      resist: resistMemberIdx[tipo]?.length ?? 0,
      immune, maxMult,
    };
  }
  return { perfil, respuestas, weakMemberIdx, resistMemberIdx };
}

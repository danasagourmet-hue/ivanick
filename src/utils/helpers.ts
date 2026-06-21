/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Daily verses list in Portuguese
export const VERSICULOS = [
  {ref: 'Salmos 23:1', texto: 'O Senhor é o meu pastor; de nada terei falta.'},
  {ref: 'Filipenses 4:13', texto: 'Tudo posso naquele que me fortalece.'},
  {ref: 'Provérbios 3:5', texto: 'Confie no Senhor de todo o seu coração e não se apoie em seu próprio entendimento.'},
  {ref: 'Salmos 46:1', texto: 'Deus é o nosso refúgio e a nossa fortaleza, auxílio sempre presente na adversidade.'},
  {ref: 'Josué 1:9', texto: 'Não fui eu que ordenei a você? Seja forte e corajoso! Não se apavore nem desanime, pois o Senhor, o seu Deus, estará com você por onde você andar.'},
  {ref: 'Romanos 8:28', texto: 'Sabemos que Deus age em todas as coisas para o bem daqueles que o amam, dos que foram chamados de acordo com o seu propósito.'},
  {ref: 'Mateus 6:33', texto: 'Busquem, pois, em primeiro lugar o Reino de Deus e a sua justiça, e todas essas coisas serão acrescentadas a vocês.'},
  {ref: 'Salmos 37:5', texto: 'Entregue o seu caminho ao Senhor; confie nele, e ele agirá.'},
  {ref: 'Isaías 41:10', texto: 'Não tema, pois estou com você; não tenha medo, pois sou o seu Deus. Eu o fortalecerei e o ajudarei; eu o segurarei com a minha mão direita vitoriosa.'},
  {ref: 'Gálatas 5:22', texto: 'Mas o fruto do Espírito é amor, alegria, paz, paciência, amabilidade, bondade, fidelidade, mansidão e domínio próprio.'},
  {ref: 'João 14:6', texto: 'Respondeu Jesus: "Eu sou o caminho, a verdade e a vida. Ninguém vem ao Pai, senão por mim.'},
  {ref: 'Provérbios 16:3', texto: 'Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.'},
  {ref: 'Romanos 12:2', texto: 'Não se amoldem ao padrão deste mundo, mas transformem-se pela renovação da sua mente, para que experimentem a boa, agradável e perfeita vontade de Deus.'},
  {ref: 'Jeremias 29:11', texto: '"Porque sou eu que conheço os planos que tenho para vocês", diz o Senhor, "planos de prosperar vocês e não de causar dano, planos de dar a vocês esperança e um futuro."' },
  {ref: 'Lucas 1:37', texto: 'Pois nada é impossível para Deus.'}
];

export function getVersiculoDoDia(dateStr?: string): {ref: string; texto: string} {
  const d = dateStr ? new Date(dateStr) : new Date();
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  const index = (dayOfYear || 0) % VERSICULOS.length;
  return VERSICULOS[index || 0];
}

// Check births and wedding milestones
export interface EventoEspecial {
  tipo: 'aniversario_ivan' | 'aniversario_veronica' | 'aniversario_nicoli' | 'mesversario_casamento' | 'dia_sete_coracao' | null;
  mensagem: string;
  bodas?: string;
  tempoCasamento?: string;
}

export function verificarEventosEspeciais(hojeStr: string): EventoEspecial {
  // hojeStr is YYYY-MM-DD
  const date = new Date(hojeStr + 'T12:00:00');
  const dia = date.getDate();
  const mes = date.getMonth() + 1; // 1-indexed

  // Ivan: 15 de novembro de 1993
  if (dia === 15 && mes === 11) {
    const idade = date.getFullYear() - 1993;
    return {
      tipo: 'aniversario_ivan',
      mensagem: `🎉 Feliz Aniversário, Ivan! Hoje você completa ${idade} anos de uma vida abençoada! Que Deus guie seus passos! 🎂`,
    };
  }

  // Veronica: 21 de fevereiro de 1997
  if (dia === 21 && mes === 2) {
    const idade = date.getFullYear() - 1997;
    return {
      tipo: 'aniversario_veronica',
      mensagem: `🎉 Parabéns, Veronica! Hoje você completa ${idade} anos de luz e alegria! Que o Senhor te cubra de bençãos! 🎂`,
    };
  }

  // Nicoli: 21 de fevereiro de 2020
  if (dia === 21 && mes === 2) {
    const idade = date.getFullYear() - 2020;
    // Note: Veronica and Nicoli share the same birthday!
    return {
      tipo: 'aniversario_nicoli',
      mensagem: `🎉 Parabéns duplo! 🎉 Hoje também é aniversário de Nicoli, completando ${idade} aninhos! Dupla festa na casa! 🥳`,
    };
  }

  // Casados em 07 de dezembro de 2024
  // Todo dia 7 o sistema ganha corações temáticos, bodas e romântico
  if (dia === 7) {
    // Calculo de meses de casado
    const dataCasamento = new Date('2024-12-07T12:00:00');
    const anosDiff = date.getFullYear() - dataCasamento.getFullYear();
    const mesesDiff = date.getMonth() - dataCasamento.getMonth();
    const totalMeses = anosDiff * 12 + mesesDiff;

    if (totalMeses >= 0) {
      const anos = Math.floor(totalMeses / 12);
      const meses = totalMeses % 12;

      let tempoStr = '';
      if (anos > 0) {
        tempoStr += `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
      }
      if (meses > 0) {
        tempoStr += `${anos > 0 ? ' e ' : ''}${meses} ${meses === 1 ? 'mês' : 'meses'}`;
      }
      if (totalMeses === 0) {
        tempoStr = 'Recém-casados!';
      }

      // Bodas de casamento (monthly / annual definitions)
      const BODAS_MENSAIS: Record<number, string> = {
        1: 'Bodas de Beijinho',
        2: 'Bodas de Sorvete',
        3: 'Bodas de Algodão-Doce',
        4: 'Bodas de Pipoca',
        5: 'Bodas de Chocolate',
        6: 'Bodas de Pluminhas',
        7: 'Bodas de Purpurina',
        8: 'Bodas de Pompons',
        9: 'Bodas de Maternidade',
        10: 'Bodas de Pintinhos',
        11: 'Bodas de Chicletes'
      };

      const BODAS_ANUAIS: Record<number, string> = {
        1: 'Bodas de Papel',
        2: 'Bodas de Algodão',
        3: 'Bodas de Trigo ou Couro',
        4: 'Bodas de Flores e Frutas',
        5: 'Bodas de Madeira ou Ferro',
      };

      let bodasName = '';
      if (meses === 0 && anos > 0) {
        bodasName = BODAS_ANUAIS[anos] || `Bodas de ${anos} Anos`;
      } else {
        bodasName = BODAS_MENSAIS[meses] || `Bodas de ${totalMeses} Meses`;
      }

      return {
        tipo: 'mesversario_casamento',
        mensagem: `💖 Feliz Mêsversário de Casamento, Veronica e Ivan! "O amor é paciente, o amor é bondoso." (1Co 13:4) 🌹`,
        bodas: bodasName,
        tempoCasamento: tempoStr,
      };
    }
  }

  return {tipo: null, mensagem: ''};
}

// Audio Recording base64 helper
export async function getAudioBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result as string;
      const strippedBase64 = base64data.split(',')[1];
      resolve(strippedBase64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

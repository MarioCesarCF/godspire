# GDD — Godspire

Documento vivo. Cada decisão tem status: **Decidido**, **Proposto** (sugestão ainda não confirmada)
ou **Aberto**. Números são ponto de partida e serão ajustados pelo simulador.

## 1. Visão

**Nome:** Godspire (subtítulo em português: Desafio dos Deuses).

RPG de torre para celular (PWA). O jogador comanda um grupo de aventureiros por uma torre de
100 andares. Combate automático, decidido na preparação. Chegar ao 100º andar zera o jogo.

**Pilares**
1. Estratégia na preparação, não na execução.
2. Nunca a mesma estratégia: andares temáticos obrigam a adaptar o grupo.
3. Personagens únicos: raridade + classe base + classe avançada.
4. Sessões curtas: incursão de 5 a 15 minutos.

**Lore (Decidido):** no passado, os deuses ergueram torres pelo mundo para desafiar a humanidade.
Ninguém sabe como surgiram, só que vieram dos deuses. Quem conquistar o topo (100º andar) ganha o
tesouro dos deuses: o direito de viver entre eles. A cidade nasceu ao pé da torre, em torno dos
aventureiros que tentam escalá-la. A torre **sobe**: andar 1 é a base, andar 100 o topo.

**Cutscene de abertura (Futuro):** os deuses enviando a torre ao mundo; depois, o grupo inicial
(guerreiro, mago, clérigo) chegando à base para explorar.

**Tom:** fantasia medieval clássica. Steampunk/dark ficam para expansões (classes e temas novos).

## 2. Loop

Cidade (contratar, equipar, configurar ações) → torre (explorar, combater, boss, chave) →
saída voluntária ou morte → cidade. Morte impõe espera em tempo real antes de voltar.

## 3. Grupo

- **Decidido:** personagem principal (do jogador) + até 4 auxiliares. O principal nunca sai.
- **Decidido:** o principal é **Épico** e customizável (retrato/rosto); o rosto é o token que anda
  no mapa e aparece no ranking.
- **Decidido:** auxiliar não morre de vez. Caído em combate: pode ser revivido na torre (poção ou
  habilidade, após o combate); sem isso, sai da incursão e espera na cidade, vivo.
- **Decidido:** aventureiros encontrados na torre podem entrar no grupo. Com grupo cheio, é
  preciso tirar alguém; o retirado volta para a cidade (casa). O encontrado não conhece a casa, então
  não pode ser mandado para lá.
- **Decidido:** retirado sem casa comprada volta para a taverna e pode ser recontratado de graça
  durante um prazo em tempo real; depois disso some e o jogador o perde. (Proposto: 24 h,
  configurável.)
- **Futuro:** sistema de lealdade (auxiliar pode abandonar o grupo).

## 4. Morte, saída e progresso

- **Decidido — morte do grupo:** teletransporte para a cidade + perda de XP + espera em tempo real.
  Itens e ouro da incursão são mantidos.
- **Decidido — perda de XP:** `perda = XP acumulado no nível atual × (andar / 100)`. Morrer no 10º
  com 100 XP no nível → perde 10. Nunca reduz nível (piso em 0 XP do nível). Fica mais punitivo
  conforme se desce.
- **Decidido:** perde XP só quem caiu. Um morto, só ele perde; grupo inteiro derrotado, todos perdem.
  Quem sobreviveu mantém o XP.
- **Decidido:** espera de 15 min para testes, configurável.
- **Decidido — saída voluntária:** pergaminho de retorno, sem penalidade.
- **Decidido — reentrada:** escolhe qualquer andar até o mais fundo já **pisado**. Pisar num andar
  o registra como recorde (e é o ponto de salvamento do ranking). Ter a chave sem ter aberto o
  próximo andar não conta: volta no andar do boss e enfrenta de novo.
- **Decidido — limite de XP por andar:** um personagem para de ganhar XP num andar ao atingir
  o nível `andar + 5`. Ex.: andar 1 até o nível 6; andar 10 até o nível 15. Impede farmar o começo.
  Sem outro teto: o nível máximo é 105.
- **Decidido — divisão do XP:** cada sobrevivente da luta recebe o valor cheio, sem dividir pelo
  grupo. Quem terminou caído não ganha.
- **Decidido:** o limite vale por personagem. Um contratado nível 1 ganha XP no andar 1 mesmo que o
  resto do grupo já não ganhe.
- **Proposto — salvamento:** automático a cada ação (passo, sala, fim de combate). Fechar o app e
  voltar retoma no mesmo ponto. Como a aleatoriedade usa semente, recarregar não muda o resultado.

## 5. Exploração

- **Decidido:** o andar é um mapa a ser revelado. O token (rosto do principal) é o grupo; a área ao
  redor é iluminada pela tocha (raio automático, generoso, sem gestão de recurso).
- **Decidido:** o jogador escolhe a direção; o conteúdo aparece conforme se aproxima: monstros,
  baús, armadilhas, portas secretas, emboscadas, aventureiros perdidos, descanso, boss.
- **Proposto — controle:** grade de salas e corredores; tocar num ponto do mapa faz o grupo andar
  até lá, parando ao revelar algo. Alternativa: arrastar o token como joystick. Testar as duas no
  protótipo.
- **Decidido — chave:** cada andar termina num boss; derrotá-lo dá a chave do próximo.
- **Proposto — temas:** 10 biomas de 10 andares (inimigos, fraquezas e resistências próprios);
  o 10º de cada bioma tem um grande chefe. Geração aleatória por semente, dentro do tema.

## 6. Atributos

| Atributo | Função |
|---|---|
| PV | Vida |
| PM | Mana para habilidades |
| ATQ / DEF | Dano e defesa físicos |
| ATM / DEFM | Dano e defesa mágicos |
| AGI | Frequência de turno e esquiva |
| PER (percepção) | Detectar armadilhas, portas secretas, emboscadas |
| SOR (sorte) | Qualidade do conteúdo dos baús e chance de crítico |

- **Proposto — dano:** `ATQ × poder_da_habilidade × 100 / (100 + DEF)` (mágico: ATM/DEFM).
- **Decidido — PER/SOR:** classes de ladino/explorador/bardo crescem mais nesses atributos.
- **Risco:** SOR serve para combate e economia, pode virar atributo obrigatório para todos. Plano B:
  tirar SOR; baú e crítico com chance baixa fixa, maior em certas classes. **Medido na Fase 2:** em
  combate ela pesa pouco (+30% de SOR sobe a vitória no boss em 1 a 2 pontos; +30% de ATQ/ATM, em
  27 a 37). Falta medir o efeito nos baús.
- **Decidido:** no mapa (armadilhas, portas secretas, baús) vale o maior PER/SOR do grupo; o crítico
  usa a SOR de quem ataca.

## 7. Raridade e crescimento

- **Decidido:** Comum, Raro, Épico, Lendário. Raridade nunca muda.
- **Decidido:** nenhum personagem é obrigatório; personagens de raridade baixa podem ter habilidades
  que resolvem andares específicos.

| Raridade | Multiplicador de crescimento | Nova habilidade a cada |
|---|---|---|
| Comum | ×1,00 | 5 níveis |
| Raro | ×1,15 | 4 níveis |
| Épico | ×1,30 | 3 níveis |
| Lendário | ×1,50 | 2 níveis |

- **Decidido:** crescimento por nível = base da classe × multiplicador da raridade, sem sorteio. A
  raridade não muda os atributos do nível 1.
- **Decidido — aprendizado:** cada classe base tem 10 habilidades: 2 iniciais fixas e 8 sorteáveis
  (5 ativas, 2 passivas, 1 utilitária). A cada intervalo da tabela, o personagem aprende uma das 8,
  na ordem sorteada pela semente dele, sem repetir.

- **Decidido:** todas as habilidades aprendidas ficam num repertório; a sequência de combate tem
  4 espaços (pode repetir habilidade). O número não cresce com o nível.
- **Decidido — três tipos de habilidade:**
  - **Ativa:** entra na sequência de combate.
  - **Passiva:** sempre ligada; aumenta atributo, muda o tipo do dano ou dá chance de um efeito.
    Tem 2 espaços próprios, separados dos de ativa.
  - **Utilitária:** fora do combate, ajuda o grupo na exploração. Exemplos: cozinhar (comida que
    cura ou dá buff), montar abrigo (descanso), ferreiro (consertar/melhorar equipamento). Qualquer
    classe pode ter, inclusive as de combate. Não ocupa espaço.

## 8. Classes

**Decidido:** 5 classes base e troca para avançada no nível 20. **Proposto:** as 15 avançadas abaixo,
a detalhar em tarefa própria, depois da Fase 2.

| Base | Avançadas |
|---|---|
| Guerreiro | Cavaleiro (tanque), Berserker (dano), Paladino (tanque + cura) |
| Ladino | Assassino (crítico), Explorador (armadilhas, portas secretas, baús), Bardo (buffs) |
| Arqueiro | Atirador (alvo único), Domador (invoca fera), Arqueiro Arcano (elemental) |
| Mago | Feiticeiro (área elemental), Bruxo (maldições), Necromante (invoca mortos) |
| Clérigo | Sacerdote (cura), Druida (cura + invocação), Monge (corpo a corpo + buffs) |

## 9. Combate

- **Decidido:** automático. O jogador define uma sequência de ações por personagem, repetida em
  loop; assiste ao log (dano, buffs, debuffs) até o fim. Se ficar lento, acelerar.
- **Proposto:** ordem de turno por AGI (quem é mais rápido age mais vezes).
- **Decidido — veneno:** dano por turno, no início do turno da vítima. Elementos (fogo, gelo) entram
  com os biomas, na Fase 3.
- **Decidido — dificuldade alvo:** grupo de 1 Épico + 2 Comuns com nível igual ao andar vence ~95%
  das lutas comuns e 60–70% dos bosses.
- **Futuro:** condições estilo gambit ("se aliado com PV < 30% → Curar").

## 10. Cidade

- **Decidido — taverna:** lista de aventureiros/mercenários à venda (raridade sorteada). A lista
  renova toda vez que o jogador entra e sai da torre. É possível **reservar** 1–2 da lista; a
  reserva não expira até o jogador desfazer.
- **Decidido — casa:** banco de personagens reserva + baú de itens. Necessária para trocar membros.
- **A definir:** loja de itens, troca de itens, compra de habilidades.

## 11. Online, ranking e conquistas

- **Decidido:** jogável offline com salvamento local; sincroniza com a nuvem quando há rede.
- **Decidido (MVP online):** ranking por andar mais fundo pisado; conquistas únicas do tipo
  "primeiro a…" (chegar ao 10º andar, conseguir um lendário etc.).
- **Proposto:** espera da morte e recordes validados pela hora do servidor (o relógio do celular é
  burlável). Combate com semente permite reexecutar no servidor para checar.
- **Futuro:** amigos, eventos, premiação semanal/mensal.

## 12. Monetização (fora do MVP)

- **Decidido:** sem gacha. Proteger o ranking de pay-to-win.
- **Candidatos, do mais seguro ao mais arriscado para o ranking:**
  1. Cosméticos: customização do rosto/retrato, molduras de carta, temas. Zero impacto no ranking.
  2. Mais vagas de reserva na taverna; mais espaço na casa.
  3. Anúncio recompensado para reduzir a espera (com limite diário).
  4. Pular a espera pagando — acelera o ranking; exigiria limite diário.
  5. Loja de itens melhores — impacto direto no ranking; evitar.
- **Para o MVP:** só deixar espera e vagas de reserva como valores configuráveis.

## 13. Visual

- **Decidido:** texto + retratos. Personagens exibidos como cartas (retrato, raridade, classe).
  No mapa, só o token com o rosto do principal.

## 14. Pendências gerais

- Tempo até zerar: medir com os primeiros andares jogáveis.
- Reviver um personagem evita a perda de XP dele? Decidir na Fase 3.
- Tamanho do grupo: 5 personagens vencem 100% dos bosses calibrados para 3. Decidir se a torre
  escala com o grupo.
- Raridade: no andar 20, com nível = andar, um grupo só de Comuns vence 8% dos bosses e um só de
  Épicos, 98%. Conferir se combina com "nenhum personagem é obrigatório" (§7).
- Desgaste: a dificuldade alvo (§9) supõe PV e PM cheios em cada luta. Definir a recuperação entre
  lutas na Fase 3 e recalibrar.

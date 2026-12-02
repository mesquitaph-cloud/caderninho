import UIKit
import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

// A Atividade ao Vivo do sono: tela de bloqueio e Ilha Dinâmica (item 116; prévia v02 aprovada em 29/11).
// Vive na mesma extensão da mamada. Na Ilha Dinâmica compacta e mínima vão a capivara e o relógio, sem os zz.

// Cores do Soneca (styles.css): o azul-céu do sono, o texto do botão e o traço da capivara no escuro.
private let ceu = Color(red: 156.0 / 255, green: 200.0 / 255, blue: 240.0 / 255)          // --sleep (dia)
private let ceuTinta = Color(red: 31.0 / 255, green: 78.0 / 255, blue: 128.0 / 255)   // --sleep-ink (dia)
private let capiTraco = Color(red: 230.0 / 255, green: 205.0 / 255, blue: 181.0 / 255) // --mascot (noite)
// Ninar (item 121): o cartão é sempre escuro, então vai o lilás da noite (prévia v02 e v04 aprovadas em 29/11).
private let lilas = Color(red: 221.0 / 255, green: 187.0 / 255, blue: 233.0 / 255)      // botão
private let lilasTinta = Color(red: 87.0 / 255, green: 42.0 / 255, blue: 107.0 / 255)   // texto do botão
private let lilasTempo = Color(red: 210.0 / 255, green: 155.0 / 255, blue: 219.0 / 255) // tempo
private let cartao = Color(red: 43.0 / 255, green: 47.0 / 255, blue: 54.0 / 255)      // --lock

private func hhmm(_ d: Date) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: "pt_BR")
    f.dateFormat = "HH'h'mm"
    return f.string(from: d)
}

// Como o dur() do app: "45 min", "1 h", "1 h 12 min".
private func dur(_ s: TimeInterval) -> String {
    let m = max(0, Int((s / 60).rounded())), h = m / 60
    return h == 0 ? "\(m) min" : "\(h) h" + (m % 60 == 0 ? "" : " \(m % 60) min")
}

private func intervalo(_ start: Date) -> ClosedRange<Date> { start...start.addingTimeInterval(14 * 3600) }

// A capivara de CAPI_PLAIN (util.js), no recorte x 4...116, y 8...56 do desenho original.
private struct Capivara: Shape {
    func path(in r: CGRect) -> Path {
        let e = min(r.width / 112, r.height / 48)
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + (x - 4) * e, y: r.minY + (y - 8) * e) }
        var d = Path()
        func c(_ x1: CGFloat, _ y1: CGFloat, _ x2: CGFloat, _ y2: CGFloat, _ x: CGFloat, _ y: CGFloat) {
            d.addCurve(to: p(x, y), control1: p(x1, y1), control2: p(x2, y2))
        }
        d.move(to: p(73, 54)); d.addLine(to: p(12, 54))
        c(7, 54, 5.5, 51, 5.5, 45.5)
        c(5.5, 30, 16, 19, 35, 18.4)
        c(45, 18.1, 53, 18.2, 58, 18.6)
        c(62, 18.9, 64, 20, 66.5, 20)
        c(70, 20, 73.5, 15.5, 81, 15.5)
        d.addLine(to: p(100, 15.5))
        c(108.5, 15.5, 113, 21, 113, 31)
        d.addLine(to: p(113, 42))
        c(113, 46.5, 111, 49, 106.5, 49)
        d.addLine(to: p(83, 49))
        c(78.5, 49, 77.5, 54, 73, 54)
        d.closeSubpath()
        d.move(to: p(80, 15.8)); c(80, 9.5, 86.5, 8.5, 87.5, 14.6)                        // orelha
        d.move(to: p(85.5, 26.5)); d.addQuadCurve(to: p(94.5, 27), control: p(90, 30.5))  // olho
        d.move(to: p(107.6, 24.6)); d.addLine(to: p(108.3, 28))                           // focinho
        d.move(to: p(57, 54)); c(58, 48.5, 65.5, 47.5, 68.5, 53)                          // pata
        return d
    }
}

struct CapivaraDesenho: View {
    var largura: CGFloat
    var traco: CGFloat = 2.2
    var body: some View {
        Capivara()
            .stroke(capiTraco, style: StrokeStyle(lineWidth: traco, lineCap: .round, lineJoin: .round))
            .frame(width: largura, height: largura * 48 / 112)
    }
}

// Os zz em passos de 1 segundo. A tela de bloqueio não tem animação contínua, mas o relógio do sistema anda
// sozinho: na fonte SonoZZ cada algarismo é um quadro dos zz (loja/ferramentas/fonte-zz.py), e o recorte deixa
// só a unidade dos segundos. A Apple não documenta isso: conferir no aparelho. Sem a fonte, ou com a tela
// sempre ligada, os zz ficam parados (algarismo 2 = os dois z).
private struct ZZ: View {
    let start: Date
    @Environment(\.isLuminanceReduced) private var apagada
    var body: some View {
        if UIFont(name: "SonoZZ", size: 22) == nil {
            HStack(alignment: .top, spacing: 1) {
                Text("z").font(.system(size: 11, weight: .medium)).padding(.top, 8)
                Text("z").font(.system(size: 15, weight: .medium))
            }
        } else if apagada {
            Text(verbatim: "2").font(.custom("SonoZZ", fixedSize: 22))
        } else {
            Text(timerInterval: intervalo(start), countsDown: false)
                .font(.custom("SonoZZ", fixedSize: 22))
                .multilineTextAlignment(.trailing)
                .lineLimit(1)
                .frame(width: 220, alignment: .trailing)
                .frame(width: 22, height: 24, alignment: .trailing)
                .clipped()
        }
    }
}

private struct CapivaraDormindo: View {
    let start: Date
    var body: some View {
        ZStack(alignment: .bottomLeading) {
            CapivaraDesenho(largura: 104)
            ZZ(start: start).foregroundStyle(capiTraco).offset(x: 94, y: -34)
        }
        .frame(width: 118, height: 60, alignment: .bottomLeading)
        .accessibilityLabel("Capivara dormindo")
    }
}

private struct Tempo: View {
    let start: Date
    var alinhamento: TextAlignment = .trailing
    var body: some View {
        // O fim em 14 horas é o limite do app; o relógio reserva a largura do maior valor.
        Text(timerInterval: intervalo(start), countsDown: false)
            .monospacedDigit()
            .lineLimit(1)
            .multilineTextAlignment(alinhamento)
    }
}

// O molde dos três cartões (itens 125 e 135): desenho à esquerda, rótulo e tempo no centro do cartão e, no alto
// à direita, a pílula (quando há). Largura fixa no centro: o relógio do sistema ocupa tudo o que recebe e
// cobriria a pílula.
struct Topo<Desenho: View, Centro: View, Alto: View>: View {
    var largura: CGFloat = 140
    @ViewBuilder var desenho: Desenho
    @ViewBuilder var centro: Centro
    @ViewBuilder var pilula: Alto
    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            desenho.frame(maxHeight: .infinity)
            Spacer(minLength: 0)
            pilula
        }
        .frame(height: 61)
        .overlay {
            VStack(spacing: 0) { centro }
                .frame(width: largura)
                .allowsHitTesting(false)
        }
    }
}

// O contorno da pílula do alto ("Parar", "Pausar", "Continuar").
struct Pilula: View {
    let texto: String
    var recuo: CGFloat = 14
    var body: some View {
        Text(texto).font(.footnote.weight(.medium)).padding(.horizontal, recuo).padding(.vertical, 4)
            .overlay(Capsule().stroke(Color.white.opacity(0.55), lineWidth: 1))
    }
}

// A Apple pode cortar o cartão acima de 160 pontos (item 125). Com o relógio correndo não há linha de cima:
// 16 de recuo, a linha de 61, 16 de vão e o botão. Ela só aparece no aviso depois do toque, que é baixo.
private struct SonoCartao: View {
    let s: SonoAttributes.ContentState
    private var lull: Bool { s.lull == true }
    private var cor: Color { lull ? lilasTempo : ceu }
    private var topo: String { "Soneca · " + (lull ? "ninando desde " : "dormiu ") + hhmm(s.start) }
    private func feito(_ woke: Date) -> String {
        if !lull { return "Acordou às " + hhmm(woke) }
        return (s.act == "stop" ? "Parou às " : "Dormiu às ") + hhmm(woke)
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            if let woke = s.woke {
                Text(topo).font(.subheadline.weight(.medium))
                VStack(alignment: .leading, spacing: 2) {
                    Text((s.sent ? "✓ " : "") + feito(woke)).font(.title3.weight(.medium)).foregroundStyle(cor)
                    Text(s.sent ? "Dormiu " + dur(woke.timeIntervalSince(s.start)) : "Abra o Soneca com internet para enviar.")
                        .font(.subheadline).opacity(0.85)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } else if lull {
                ninando
                Button(intent: NinarDormiuIntent()) { grande("Dormiu", lilas, lilasTinta) }.buttonStyle(.plain)
            } else {
                dormindo
                Button(intent: SonoAcordouIntent()) { grande("Acordou", ceu, ceuTinta) }.buttonStyle(.plain)
            }
        }
        .foregroundStyle(.white)
    }
    // Capivara à esquerda, "Ninando há" e o tempo no centro do cartão, "Parar" no alto à direita.
    private var ninando: some View {
        Topo {
            CapivaraDesenho(largura: 88).accessibilityLabel("Capivara")
        } centro: {
            relogio("Ninando há")
        } pilula: {
            Button(intent: NinarPararIntent()) { Pilula(texto: "Parar") }.buttonStyle(.plain)
        }
    }
    // O mesmo molde, sem pílula (item 135). A capivara com os zz encolhe para os mesmos 88 de largura.
    private var dormindo: some View {
        Topo {
            CapivaraDormindo(start: s.start)
                .scaleEffect(0.75, anchor: .bottomLeading)
                .frame(width: 88, height: 45, alignment: .bottomLeading)
        } centro: {
            relogio("Dormindo há")
        } pilula: {
            EmptyView()
        }
    }
    @ViewBuilder private func relogio(_ rotulo: String) -> some View {
        Text(rotulo).font(.subheadline).opacity(0.8)
        Tempo(start: s.start, alinhamento: .center)
            .font(.system(size: 34, weight: .medium)).foregroundStyle(cor)
            .minimumScaleFactor(0.7)
    }
    private func grande(_ texto: String, _ fundo: Color, _ tinta: Color) -> some View {
        Text(texto)
            .font(.body.weight(.medium))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .foregroundStyle(tinta)
            .background(fundo, in: Capsule())
    }
}

struct SonoLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SonoAttributes.self) { ctx in
            SonoCartao(s: ctx.state)
                .padding(16)
                .activityBackgroundTint(cartao)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) {
                    SonoCartao(s: ctx.state)
                }
            } compactLeading: {
                CapivaraDesenho(largura: 34, traco: 1.6)
            } compactTrailing: {
                if let woke = ctx.state.woke {
                    Text(hhmm(woke)).foregroundStyle(ctx.state.lull == true ? lilasTempo : ceu)
                } else {
                    Tempo(start: ctx.state.start).frame(maxWidth: 60).foregroundStyle(ctx.state.lull == true ? lilasTempo : ceu)
                }
            } minimal: {
                CapivaraDesenho(largura: 24, traco: 1.3)
            }
        }
    }
}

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
private let barraCheia = Color(red: 123.0 / 255, green: 78.0 / 255, blue: 142.0 / 255)  // "Voltar a ninar", o que falta
private let barraFundo = Color(red: 51.0 / 255, green: 40.0 / 255, blue: 58.0 / 255)    // o que já passou
private let ondaClara = Color(red: 63.0 / 255, green: 127.0 / 255, blue: 189.0 / 255)  // começo da onda (prévia v08)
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

// A capivara de CAPI_PLAIN (util.js), no recorte x 4...116, y 8...56 do desenho original. O olho vai à parte.
private func ponto(_ x: CGFloat, _ y: CGFloat, _ r: CGRect) -> CGPoint {
    let e = min(r.width / 112, r.height / 48)
    return CGPoint(x: r.minX + (x - 4) * e, y: r.minY + (y - 8) * e)
}

private struct Capivara: Shape {
    func path(in r: CGRect) -> Path {
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { ponto(x, y, r) }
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
        d.move(to: p(107.6, 24.6)); d.addLine(to: p(108.3, 28))                           // focinho
        d.move(to: p(57, 54)); c(58, 48.5, 65.5, 47.5, 68.5, 53)                          // pata
        return d
    }
}

private struct OlhoFechado: Shape {
    func path(in r: CGRect) -> Path {
        var d = Path()
        d.move(to: ponto(85.5, 26.5, r)); d.addQuadCurve(to: ponto(94.5, 27, r), control: ponto(90, 30.5, r))
        return d
    }
}

private struct OlhoAberto: Shape {
    func path(in r: CGRect) -> Path {
        let c = ponto(90, 27, r), raio = 2.6 * min(r.width / 112, r.height / 48)
        return Path(ellipseIn: CGRect(x: c.x - raio, y: c.y - raio, width: 2 * raio, height: 2 * raio))
    }
}

struct CapivaraDesenho: View {
    var largura: CGFloat
    var traco: CGFloat = 2.2
    var aberto = false   // o olho, no "Acordou"
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    // Escrito à mão: com as propriedades privadas, o da própria linguagem não valeria no MamadaWidget.swift.
    init(largura: CGFloat, traco: CGFloat = 2.2, aberto: Bool = false) {
        self.largura = largura
        self.traco = traco
        self.aberto = aberto
    }
    var body: some View {
        let parado = apagada || semMovimento
        let estilo = StrokeStyle(lineWidth: traco, lineCap: .round, lineJoin: .round)
        ZStack {
            Capivara().stroke(capiTraco, style: estilo)
            OlhoFechado().stroke(capiTraco, style: estilo)
                .opacity(aberto ? 0 : 1)
                .animation(parado ? nil : Animation.easeOut(duration: 0.16).delay(0.75), value: aberto)
            OlhoAberto().fill(capiTraco)
                .scaleEffect(x: 1, y: aberto ? 1 : 0.1, anchor: UnitPoint(x: 86.0 / 112, y: 19.0 / 48))
                .opacity(aberto ? 1 : 0)
                .animation(parado ? nil : Animation.spring(response: 0.26, dampingFraction: 0.6).delay(0.85), value: aberto)
        }
        .frame(width: largura, height: largura * 48 / 112)
    }
}

// Um trecho de um movimento: vai de "parado" ao valor quando "ligado" vira verdadeiro. O sistema só anima de
// um estado para outro, então o vai e volta é a soma de trechos com atrasos, que no fim se anulam.
private struct Trecho: ViewModifier {
    let ligado: Bool
    var x: CGFloat = 1
    var y: CGFloat = 1
    var graus: Double = 0
    let atraso: Double
    let duracao: Double
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    func body(content: Content) -> some View {
        content
            .scaleEffect(x: ligado ? x : 1, y: ligado ? y : 1, anchor: .bottom)
            .rotationEffect(.degrees(ligado ? graus : 0), anchor: .bottom)
            .animation(ligado && !apagada && !semMovimento ? Animation.easeInOut(duration: duracao).delay(atraso) : nil, value: ligado)
    }
}

// A capivara se acomoda ao dormir e se espreguiça ao acordar (item 129), com a base no lugar.
private extension View {
    func mexe(dormiu: Bool, acordou: Bool) -> some View {
        self.modifier(Trecho(ligado: dormiu, x: 1.03, y: 0.88, atraso: 0.3, duracao: 0.45))
            .modifier(Trecho(ligado: dormiu, x: 1 / 1.03, y: 1 / 0.88, atraso: 0.75, duracao: 0.45))
            .modifier(Trecho(ligado: acordou, x: 1.05, y: 0.84, atraso: 0, duracao: 0.33))
            .modifier(Trecho(ligado: acordou, x: 0.95 / 1.05, y: 1.18 / 0.84, atraso: 0.33, duracao: 0.42))
            .modifier(Trecho(ligado: acordou, graus: -2, atraso: 0.75, duracao: 0.18))
            .modifier(Trecho(ligado: acordou, x: 1.03 / 0.95, y: 0.95 / 1.18, graus: 2, atraso: 0.93, duracao: 0.3))
            .modifier(Trecho(ligado: acordou, x: 1 / 1.03, y: 1 / 0.95, atraso: 1.23, duracao: 0.27))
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

// A capivara do cartão: a mesma nos três momentos, para o sistema animar de um para o outro. Os zz entram um
// depois do outro (cada cópia mostra um z da fonte) e, ao acordar, crescem e somem.
private struct CapivaraSono: View {
    let start: Date
    let dormiu: Bool
    let acordou: Bool
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    private var zz: Bool { dormiu && !acordou }
    var body: some View {
        ZStack(alignment: .bottomLeading) {
            CapivaraDesenho(largura: 104, traco: dormiu ? 2.2 : 2.6, aberto: acordou)
                .mexe(dormiu: dormiu, acordou: acordou)
            ZStack {
                if zz {
                    z(0, x: 0, largura: 10).transition(entraESai(0))
                    z(1, x: 10, largura: 12).transition(entraESai(1))
                }
            }
            .frame(width: 22, height: 24)
            .foregroundStyle(capiTraco)
            .offset(x: 94, y: -34)
        }
        .frame(width: 118, height: 60, alignment: .bottomLeading)
        // Ninando ela é um pouco maior (88 de largura) que dormindo, onde sobra lugar para os zz.
        .scaleEffect(dormiu ? 0.75 : 88.0 / 104, anchor: .bottomLeading)
        .animation(apagada || semMovimento ? nil : Animation.easeInOut(duration: 0.9).delay(0.3), value: dormiu)
        .frame(width: 88, height: 45, alignment: .bottomLeading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(zz ? "Capivara dormindo" : "Capivara")
    }
    private func z(_ i: Int, x: CGFloat, largura: CGFloat) -> some View {
        ZZ(start: start)
            .frame(width: 22, height: 24, alignment: .trailing)
            .mask(alignment: .leading) { Rectangle().frame(width: largura).offset(x: x) }
    }
    private func entraESai(_ i: Int) -> AnyTransition {
        if apagada || semMovimento { return .identity }
        let entra = AnyTransition.offset(x: -6, y: 10).combined(with: .scale(scale: 0.4)).combined(with: .opacity)
            .animation(.spring(response: 0.45, dampingFraction: 0.6).delay(1.0 + 0.22 * Double(i)))
        let sai = AnyTransition.scale(scale: 1.9).combined(with: .opacity)
            .animation(.easeOut(duration: 0.32).delay(0.3 + 0.13 * Double(i)))
        return .asymmetric(insertion: entra, removal: sai)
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

// Os três momentos do cartão. Cada um é uma atualização da Atividade, e o sistema anima a troca (item 129).
private enum Fase: Hashable { case ninando, dormindo, acordou }

private extension SonoAttributes.ContentState {
    var fase: Fase {
        if lull == true { return .ninando }
        return woke == nil ? .dormindo : .acordou
    }
}

// O texto velho sobe e some; o novo entra por baixo.
private func troca(_ fase: Fase, parado: Bool) -> AnyTransition {
    if parado { return .identity }
    let entra = AnyTransition.offset(y: 16).combined(with: .opacity)
        .animation(.spring(response: 0.45, dampingFraction: 0.75).delay(fase == .acordou ? 0.9 : 0.55))
    let sai = AnyTransition.offset(y: -14).combined(with: .opacity)
        .animation(.easeIn(duration: 0.3).delay(fase == .ninando ? 0.35 : 0.7))
    return .asymmetric(insertion: entra, removal: sai)
}

// A onda de "Cor do sono": nasce no centro do botão, cresce por trás do conteúdo e some. Antes e depois da
// troca ela é invisível.
private struct Onda: View {
    let passou: Bool
    let tamanho: CGFloat
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    var body: some View {
        let parado = apagada || semMovimento
        let cores = Gradient(stops: [.init(color: ondaClara, location: 0), .init(color: ceuTinta, location: 0.35),
                                     .init(color: ceuTinta.opacity(0), location: 0.66)])
        Circle()
            .fill(RadialGradient(gradient: cores, center: .center, startRadius: 0, endRadius: tamanho * 0.707))
            .frame(width: tamanho, height: tamanho)
            .scaleEffect(passou ? 1.1 : 0.05)
            .animation(passou && !parado ? Animation.easeInOut(duration: 1.7) : nil, value: passou)
            .opacity(passou ? 1 : 0)
            .animation(passou && !parado ? Animation.easeOut(duration: 0.85) : nil, value: passou)
            .opacity(passou ? 0 : 1)
            .animation(passou && !parado ? Animation.easeIn(duration: 0.85).delay(0.85) : nil, value: passou)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

// O berço do Ninar (ICON.ninar, util.js), num quadro de 24.
private struct Berco: Shape {
    func path(in r: CGRect) -> Path {
        let e = min(r.width, r.height) / 24
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * e, y: r.minY + y * e) }
        var c = Path()
        c.move(to: p(4, 11))
        c.addLine(to: p(20, 11))
        c.addCurve(to: p(12, 18), control1: p(20, 14.9), control2: p(16.4, 18))
        c.addCurve(to: p(4, 11), control1: p(7.6, 18), control2: p(4, 14.9))
        c.addCurve(to: p(12, 4), control1: p(4, 7.1), control2: p(7.6, 4))
        c.addLine(to: p(12, 11))
        c.move(to: p(3, 19))
        c.addCurve(to: p(21, 19), control1: p(8, 22), control2: p(16, 22))
        return c
    }
}

// "Voltar a ninar" (item 212): a barra se esvazia em 10 segundos, sem números. Quem anima é o sistema.
private struct VoltarANinar: View {
    let ate: Date
    let tocado: Bool
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    var body: some View {
        let parado = apagada || semMovimento
        ZStack {
            barraFundo
            ProgressView(timerInterval: ate.addingTimeInterval(-10)...ate, countsDown: true,
                         label: { EmptyView() }, currentValueLabel: { EmptyView() })
                .progressViewStyle(.linear)
                .tint(barraCheia)
                .scaleEffect(x: 1, y: 12)
            Text("Voltar a ninar")
                .rotationEffect(.degrees(tocado ? 120 : 0))
                .scaleEffect(tocado ? 0.5 : 1)
                .opacity(tocado ? 0 : 1)
                .animation(tocado && !parado ? Animation.easeIn(duration: 0.2) : nil, value: tocado)
            Berco().stroke(style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                .frame(width: 24, height: 24)
                .rotationEffect(.degrees(tocado ? 0 : -120))
                .scaleEffect(tocado ? 1.15 : 0.4)
                .opacity(tocado ? 1 : 0)
                .animation(tocado && !parado ? Animation.spring(response: 0.38, dampingFraction: 0.55).delay(0.2) : nil, value: tocado)
        }
        .font(.body.weight(.medium))
        .frame(height: 42)
        .clipShape(Capsule())
    }
}

// O desenho do botão grande. No toque, como no app (confirmSave): o texto gira, encolhe e some; o ícone entra
// girando, com um leve salto.
private struct Confirma: View {
    let texto: String
    let icone: String
    let tocado: Bool
    let fundo: Color
    let tinta: Color
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    var body: some View {
        let parado = apagada || semMovimento
        ZStack {
            Text(texto)
                .rotationEffect(.degrees(tocado ? 120 : 0))
                .scaleEffect(tocado ? 0.5 : 1)
                .opacity(tocado ? 0 : 1)
                .animation(tocado && !parado ? Animation.easeIn(duration: 0.2) : nil, value: tocado)
            Image(systemName: icone)
                .rotationEffect(.degrees(tocado ? 0 : -120))
                .scaleEffect(tocado ? 1.15 : 0.4)
                .opacity(tocado ? 1 : 0)
                .animation(tocado && !parado ? Animation.spring(response: 0.38, dampingFraction: 0.55).delay(0.2) : nil, value: tocado)
        }
        .font(.body.weight(.medium))
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .foregroundStyle(tinta)
        .background(fundo, in: Capsule())
        .accessibilityHidden(true)
    }
}

// A Apple pode cortar o cartão acima de 160 pontos (item 125). Com o relógio correndo não há linha de cima:
// 16 de recuo, a linha de 61, 16 de vão e o botão. Ela só aparece no aviso depois do toque, que é baixo.
private struct SonoCartao: View {
    let s: SonoAttributes.ContentState
    var vencido = false   // isStale: passou a hora do "Voltar a ninar" sem o app tirar o botão
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    private var parado: Bool { apagada || semMovimento }
    private var lull: Bool { s.lull == true }
    private var cor: Color { lull ? lilasTempo : ceu }
    private var topo: String { "Soneca · " + (lull ? "ninando desde " : "dormiu ") + hhmm(s.start) }
    private func feito(_ woke: Date) -> String {
        if !lull { return "Acordou às " + hhmm(woke) }
        return (s.act == "stop" ? "Parou às " : "Dormiu às ") + hhmm(woke)
    }
    var body: some View {
        Group {
            // O "Acordou" enviado fica no mesmo molde, para a capivara se espreguiçar. O resto é o aviso.
            if let woke = s.woke, lull || !s.sent {
                aviso(woke)
            } else {
                vivo
            }
        }
        .foregroundStyle(.white)
        .transaction { if parado { $0.animation = nil } }
    }
    private func aviso(_ woke: Date) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(topo).font(.subheadline.weight(.medium))
            VStack(alignment: .leading, spacing: 2) {
                Text((s.sent ? "✓ " : "") + feito(woke)).font(.title3.weight(.medium)).foregroundStyle(cor)
                Text(s.sent ? "Dormiu " + dur(woke.timeIntervalSince(s.start)) : "Abra o Soneca com internet para enviar.")
                    .font(.subheadline).opacity(0.85)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
    // Capivara à esquerda, o rótulo e o tempo no centro do cartão, "Parar" no alto à direita só no Ninar.
    private var vivo: some View {
        VStack(spacing: 16) {
            Topo {
                CapivaraSono(start: s.start, dormiu: !lull, acordou: s.fase == .acordou)
            } centro: {
                ZStack {
                    relogio
                        .id(s.fase)
                        .transition(troca(s.fase, parado: parado))
                }
            } pilula: {
                if lull {
                    Button(intent: NinarPararIntent()) { Pilula(texto: "Parar") }.buttonStyle(.plain)
                        .transition(parado ? AnyTransition.identity : AnyTransition.opacity.animation(.easeOut(duration: 0.25)))
                }
            }
            HStack(spacing: 8) {
                if s.fase == .dormindo, let lugar = s.place {
                    let texto = lugar == "berco" ? "Voltou para o colo" : "Coloquei no berço"
                    Button(intent: SonoLugarIntent()) {
                        Text(texto).font(.footnote.weight(.medium)).foregroundStyle(ceu)
                            .lineLimit(1).minimumScaleFactor(0.8)
                            .frame(width: 146).padding(.vertical, 11)
                            .overlay(Capsule().stroke(ceu, lineWidth: 1))
                            .contentShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
                botao
            }
        }
        // O centro da onda é o centro do botão (21 acima da base).
        .background(alignment: .bottom) { Onda(passou: !lull, tamanho: 900).offset(y: 450 - 21) }
    }
    @ViewBuilder private var relogio: some View {
        VStack(spacing: 0) {
            if let woke = s.woke {
                Text("Acordou às").font(.subheadline).opacity(0.8)
                Text(hhmm(woke)).font(.system(size: 34, weight: .medium)).foregroundStyle(ceu)
            } else {
                Text(lull ? "Ninando há" : "Dormindo há").font(.subheadline).opacity(0.8)
                Tempo(start: s.start, alinhamento: .center)
                    .font(.system(size: 34, weight: .medium)).foregroundStyle(cor)
                    .minimumScaleFactor(0.7)
            }
        }
    }
    // Os desenhos ficam à parte do toque, para continuarem os mesmos de um momento para o outro. O "Acordou"
    // se abre do centro por cima do "Dormiu", no tempo e na curva da onda.
    private var botao: some View {
        let dormindo = s.fase == .dormindo
        let ninarDeNovo = s.fase == .acordou && !vencido ? s.again : nil
        return ZStack {
            if let ate = ninarDeNovo {
                VoltarANinar(ate: ate, tocado: s.tap == true)
                    .transition(parado ? AnyTransition.identity : AnyTransition.opacity.animation(.easeOut(duration: 0.35)))
            } else if s.fase != .acordou {
                Confirma(texto: "Dormiu", icone: "moon", tocado: !lull || s.tap == true, fundo: lilas, tinta: lilasTinta)
                    .opacity(lull ? 1 : 0)
                    .animation(!lull && !parado ? Animation.linear(duration: 0.01).delay(1.2) : nil, value: lull)
                Confirma(texto: "Acordou", icone: "checkmark", tocado: dormindo && s.tap == true, fundo: ceu, tinta: ceuTinta)
                    .mask { Circle().frame(width: 600, height: 600).scaleEffect(lull ? 0.001 : 1) }
                    .animation(!lull && !parado ? Animation.easeInOut(duration: 1.7) : nil, value: lull)
                    .transition(parado ? AnyTransition.identity : AnyTransition.opacity.animation(.easeInOut(duration: 0.6).delay(0.2)))
            } else if let woke = s.woke {
                Text("✓ Dormiu " + dur(woke.timeIntervalSince(s.start)))
                    .font(.subheadline.weight(.medium))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(Color.white.opacity(0.12), in: Capsule())
                    .transition(parado ? AnyTransition.identity : AnyTransition.opacity.animation(.easeOut(duration: 0.4).delay(0.65)))
            }
        }
        .overlay {
            if s.fase == .ninando {
                Button(intent: NinarDormiuIntent()) { alvo }.buttonStyle(.plain).accessibilityLabel("Dormiu")
            } else if s.fase == .dormindo {
                Button(intent: SonoAcordouIntent()) { alvo }.buttonStyle(.plain).accessibilityLabel("Acordou")
            } else if ninarDeNovo != nil, s.tap != true {
                Button(intent: VoltarANinarIntent()) { alvo }.buttonStyle(.plain).accessibilityLabel("Voltar a ninar")
            }
        }
    }
    private var alvo: some View { Capsule().fill(Color.white.opacity(0.001)) }
}

// Na faixa compacta: a mesma onda, o mesmo movimento da capivara e a troca do tempo; sem zz.
private struct CapivaraCompacta: View {
    let s: SonoAttributes.ContentState
    var largura: CGFloat
    var traco: CGFloat
    var body: some View {
        CapivaraDesenho(largura: largura, traco: traco, aberto: s.fase == .acordou)
            .mexe(dormiu: s.lull != true, acordou: s.fase == .acordou)
    }
}

private struct TempoCompacto: View {
    let s: SonoAttributes.ContentState
    @Environment(\.isLuminanceReduced) private var apagada
    @Environment(\.accessibilityReduceMotion) private var semMovimento
    var body: some View {
        ZStack(alignment: .trailing) {
            Group {
                if let woke = s.woke {
                    Text(hhmm(woke))
                } else {
                    Tempo(start: s.start).frame(maxWidth: 60)
                }
            }
            .foregroundStyle(s.lull == true ? lilasTempo : ceu)
            .id(s.fase)
            .transition(troca(s.fase, parado: apagada || semMovimento))
        }
    }
}

struct SonoLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SonoAttributes.self) { ctx in
            SonoCartao(s: ctx.state, vencido: ctx.isStale)
                .padding(16)
                .activityBackgroundTint(cartao)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) {
                    SonoCartao(s: ctx.state, vencido: ctx.isStale)
                }
            } compactLeading: {
                CapivaraCompacta(s: ctx.state, largura: 34, traco: 1.6)
                    .background { Onda(passou: ctx.state.lull != true, tamanho: 140) }
            } compactTrailing: {
                TempoCompacto(s: ctx.state)
            } minimal: {
                CapivaraCompacta(s: ctx.state, largura: 24, traco: 1.3)
            }
        }
    }
}

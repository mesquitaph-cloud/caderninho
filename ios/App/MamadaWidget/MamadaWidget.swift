import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

// O widget da Atividade ao Vivo da mamada: tela de bloqueio e Ilha Dinâmica. Textos aprovados em 28/10
// (prévia do cronômetro). A fonte é a do sistema: a Apple não deixa trocar aqui.

@main
struct MamadaWidgets: WidgetBundle {
    var body: some Widget {
        MamadaLiveActivity()
        SonoLiveActivity()   // o sono (item 116), em SonoWidget.swift
    }
}

// Cores do Soneca (styles.css): menta da mamada e o fundo e o número da tela de bloqueio.
private let menta = Color(red: 158.0 / 255, green: 217.0 / 255, blue: 184.0 / 255)       // --feed
private let mentaTinta = Color(red: 31.0 / 255, green: 90.0 / 255, blue: 59.0 / 255)  // --feed-ink
private let fundo = Color(red: 43.0 / 255, green: 47.0 / 255, blue: 54.0 / 255)       // --lock
private let numero = Color(red: 158.0 / 255, green: 217.0 / 255, blue: 184.0 / 255)      // --lock-num

private func mss(_ s: Double) -> String {
    let n = Int(s), h = n / 3600, m = n / 60 % 60, x = n % 60
    return h > 0 ? String(format: "%d:%02d:%02d", h, m, x) : String(format: "%d:%02d", m, x)
}

private func rotulo(_ s: MamadaAttributes.ContentState) -> String {
    s.run == nil ? "Mamada pausada" : s.run == "l" ? "Mamando · esquerdo" : "Mamando · direito"
}

private struct Tempo: View {
    let s: MamadaAttributes.ContentState
    var body: some View {
        if s.run != nil {
            // O relógio mede a largura pelo maior valor do intervalo: com um fim muito longe, ele fica largo
            // demais e empurra o resto para fora da tela. O app pausa sozinho em 2 horas; 3 horas sobram.
            Text(timerInterval: s.from...s.from.addingTimeInterval(3 * 3600), countsDown: false)
        } else {
            Text(mss(s.total))
        }
    }
}

// O mesmo molde do ninando (item 135): capivara, rótulo e tempo no centro, "Pausar" (ou "Continuar") no alto
// à direita; embaixo, "Trocar" e "Terminar", ou só "Terminar" na pausa. Altura como a do ninando (~151 pontos).
private struct Bloqueio: View {
    let s: MamadaAttributes.ContentState
    var body: some View {
        VStack(spacing: 16) {
            Topo(largura: 150) {
                CapivaraDesenho(largura: 88).accessibilityLabel("Capivara")
            } centro: {
                Text(rotulo(s)).font(.subheadline).opacity(0.8).lineLimit(1).minimumScaleFactor(0.8)
                Tempo(s: s)
                    .font(.system(size: 34, weight: .medium))
                    .monospacedDigit()
                    .foregroundStyle(numero)
                    .multilineTextAlignment(.center)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            } pilula: {
                if s.run != nil {
                    Button(intent: MamadaPausarIntent()) { Pilula(texto: "Pausar", recuo: 12) }.buttonStyle(.plain)
                } else {
                    Button(intent: MamadaTocarIntent()) { Pilula(texto: "Continuar", recuo: 12) }.buttonStyle(.plain)
                }
            }
            HStack(spacing: 8) {
                if s.run != nil {
                    Button(intent: MamadaTocarIntent()) { grande("Trocar", Color.white.opacity(0.18), .white) }
                        .buttonStyle(.plain)
                }
                Button(intent: MamadaTerminarIntent()) { grande("Terminar", menta, mentaTinta) }
                    .buttonStyle(.plain)
            }
        }
        .foregroundStyle(.white)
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

struct MamadaLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: MamadaAttributes.self) { ctx in
            Bloqueio(s: ctx.state)
                .padding(16)
                .activityBackgroundTint(fundo)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) {
                    Bloqueio(s: ctx.state)
                }
            } compactLeading: {
                CapivaraDesenho(largura: 34, traco: 1.6)
            } compactTrailing: {
                Tempo(s: ctx.state).monospacedDigit().frame(maxWidth: 52).foregroundStyle(numero)
            } minimal: {
                CapivaraDesenho(largura: 24, traco: 1.3)
            }
        }
    }
}

# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Item 139: R8 ligado no release. Plugins do Capacitor, login e Firebase já trazem as próprias regras.
# Aqui fica só o código do Soneca (plugins da tela de bloqueio, aviso do sono, receptores).
-keep class br.app.soneca.** { *; }

# Guarda número de linha nos relatórios de erro (o mapping.txt desfaz os nomes).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Item 171: com a otimização ligada, o R8 não pode mexer no que o Capacitor acha por nome/anotação
# (ele procura os plugins e os métodos chamados pelo JavaScript só quando o app roda).
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }

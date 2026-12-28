$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class ActiveWindow { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'
$handle = [ActiveWindow]::GetForegroundWindow()
$root = [Windows.Automation.AutomationElement]::FromHandle($handle)
$program = (Get-Process -Id $root.Current.ProcessId).ProcessName
$windowName = $root.Current.Name
$allowed = @('ControlType.Button','ControlType.CheckBox','ControlType.RadioButton','ControlType.TabItem','ControlType.ListItem')
if ($env:AYLIN_MODE -eq 'inspect') {
    $answer = [Windows.Forms.MessageBox]::Show("$program - $windowName`n¿Mostrar nombres de controles en Aylin? Pueden contener información privada. En el chat con voz se pueden leer en alto los cinco primeros.",'Aylin - Windows','YesNo','Question','Button2')
    if ($answer -ne 'Yes') { 'Cancelado.'; return }
    Start-Sleep -Milliseconds 250
    if ([ActiveWindow]::GetForegroundWindow() -ne $handle -or $root.Current.Name -ne $windowName) { 'Cambió la ventana.'; return }
    $condition = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::IsControlElementProperty,$true)
    $items = $root.FindAll([Windows.Automation.TreeScope]::Descendants,$condition)
    $labels = @($items | ForEach-Object {
        $current = $_.Current
        if ($current.ControlType.ProgrammaticName -in $allowed -and !$current.IsPassword -and $current.IsEnabled -and !$current.IsOffscreen -and !$current.BoundingRectangle.IsEmpty -and $current.Name -match '^[^\p{Cc}\p{Cf}→]{1,100}$') {
            $current.Name
        }
    })
    "$program - controles visibles"
    $itemsByName = @($labels | Group-Object | Where-Object { $_.Count -eq 1 } | Select-Object -First 35)
    if (!$itemsByName.Count) { 'No hay controles únicos compatibles.' }
    $itemsByName | ForEach-Object { $_.Name }
    return
}
if ($env:AYLIN_MODE -ne 'control') { 'Modo desconocido.'; return }
$steps = @($env:AYLIN_CONTROL -split '→' | ForEach-Object { $_.Trim() })
if ($steps.Count -gt 4 -or @($steps | Where-Object { !$_.Length -or $_.Length -gt 100 }).Count) {
    'Escribe de uno a cuatro nombres exactos.'; return
}
function Find-UniqueControl {
    if ([ActiveWindow]::GetForegroundWindow() -ne $handle) { throw 'Window changed' }
    $found = $root.FindAll([Windows.Automation.TreeScope]::Descendants,$condition)
    $items = @($found | Where-Object {
        $c = $_.Current
        $c.IsEnabled -and !$c.IsOffscreen -and !$c.IsPassword -and !$c.BoundingRectangle.IsEmpty -and
        $c.ControlType.ProgrammaticName -in $allowed
    })
    if ($items.Count -ne 1) { throw 'Ambiguous or absent' }
    return $items[0]
}
try {
  $step = 0
  foreach ($target in $steps) {
    $step++
    $condition = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,$target,[Windows.Automation.PropertyConditionFlags]::IgnoreCase)
    $item = Find-UniqueControl
    $id = $item.GetRuntimeId() -join ','
    if (!$id) { throw 'Invalid ID' }
    $pattern = $null
    if ($item.TryGetCurrentPattern([Windows.Automation.TogglePattern]::Pattern,[ref]$pattern)) {
        $before = $pattern.Current.ToggleState
        $action = 'Cambiar estado desde '+$before
    } elseif ($item.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern,[ref]$pattern)) {
        if ($pattern.Current.IsSelected) { 'Ya estaba seleccionado.'; continue }
        $action = 'Seleccionar'
    } elseif ($item.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern,[ref]$pattern)) {
        $action = 'Pulsar'
    } else { 'Control incompatible.'; return }
    $program = (Get-Process -Id $root.Current.ProcessId).ProcessName
    $title = $root.Current.Name
    $message = "Paso $step de $($steps.Count)`n$program - $title`n$action [$target]`n¿Autorizar una vez?"
    $ok = [Windows.Forms.MessageBox]::Show($message,'Aylin - Windows','YesNo','Question','Button2')
    if ($ok -ne 'Yes') { 'Cancelado.'; return }
    Start-Sleep -Milliseconds 250
    $again = Find-UniqueControl
    if (($again.GetRuntimeId() -join ',') -ne $id -or $root.Current.Name -ne $title) { throw 'Control changed' }
    if ($action -eq 'Pulsar') { $pattern.Invoke(); 'Acción enviada sin verificación. Comprueba el resultado.'; return }
    if ($action -eq 'Seleccionar') { $pattern.Select() }
    else {
        if ($pattern.Current.ToggleState -ne $before) { throw 'State changed' }
        $pattern.Toggle()
    }
    $verified = $false
    for ($i=0; $i -lt 10; $i++) {
        Start-Sleep -Milliseconds 100
        if ($action -eq 'Seleccionar') {
            if ($pattern.Current.IsSelected) { 'Selección verificada.'; $verified = $true; break }
        } elseif ($pattern.Current.ToggleState -ne $before) { 'Cambio verificado: '+$pattern.Current.ToggleState; $verified = $true; break }
    }
    if (!$verified) { 'No pude verificar el cambio. Revisa la ventana.'; return }
  }
} catch { 'No pude confirmar el control o su resultado. Revisa la ventana y el nombre exacto antes de repetir.' }

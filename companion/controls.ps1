$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class ActiveWindow { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'
$handle = [ActiveWindow]::GetForegroundWindow()
$root = [Windows.Automation.AutomationElement]::FromHandle($handle)
$target = $env:AYLIN_CONTROL
$condition = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,$target,[Windows.Automation.PropertyConditionFlags]::IgnoreCase)
function Find-UniqueControl {
    if ([ActiveWindow]::GetForegroundWindow() -ne $handle) { throw 'Window changed' }
    $found = $root.FindAll([Windows.Automation.TreeScope]::Descendants,$condition)
    $items = @($found | Where-Object {
        $c = $_.Current
        $c.IsEnabled -and !$c.IsOffscreen -and !$c.IsPassword -and !$c.BoundingRectangle.IsEmpty -and
        $c.ControlType.ProgrammaticName -in @('ControlType.Button','ControlType.CheckBox','ControlType.RadioButton','ControlType.TabItem','ControlType.ListItem')
    })
    if ($items.Count -ne 1) { throw 'Ambiguous or absent' }
    return $items[0]
}
try {
    $item = Find-UniqueControl
    $id = $item.GetRuntimeId() -join ','
    if (!$id) { throw 'Invalid ID' }
    $pattern = $null
    if ($item.TryGetCurrentPattern([Windows.Automation.TogglePattern]::Pattern,[ref]$pattern)) {
        $before = $pattern.Current.ToggleState
        $action = 'Cambiar estado desde '+$before
    } elseif ($item.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern,[ref]$pattern)) {
        if ($pattern.Current.IsSelected) { 'Ya estaba seleccionado.'; return }
        $action = 'Seleccionar'
    } elseif ($item.TryGetCurrentPattern([Windows.Automation.InvokePattern]::Pattern,[ref]$pattern)) {
        $action = 'Pulsar'
    } else { 'Control incompatible.'; return }
    $program = (Get-Process -Id $root.Current.ProcessId).ProcessName
    $title = $root.Current.Name
    $message = "$program - $title`n$action [$target]`n¿Autorizar una vez?"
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
    for ($i=0; $i -lt 10; $i++) {
        Start-Sleep -Milliseconds 100
        if ($action -eq 'Seleccionar') {
            if ($pattern.Current.IsSelected) { 'Selección verificada.'; return }
        } elseif ($pattern.Current.ToggleState -ne $before) { 'Cambio verificado: '+$pattern.Current.ToggleState; return }
    }
    'No pude verificar el cambio. Revisa la ventana.'
} catch { 'No pude confirmar el control o su resultado. Revisa la ventana y el nombre exacto antes de repetir.' }

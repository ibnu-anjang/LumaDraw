Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

$ErrorActionPreference = 'Stop'

$repoDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $repoDir

# Read PORT from .env if present
$port = 8080
$envFile = Join-Path $repoDir '.env'
if (Test-Path $envFile) {
  foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*PORT\s*=\s*"?(\d+)"?\s*$') {
      $port = [int]$matches[1]
    }
  }
}

$appUrl = "http://localhost:$port"
$viewerUrl = "http://localhost:$port/?view=stage"
$logFile = Join-Path $env:TEMP 'lumadraw-ui-action.log'

[xml]$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="LumaDraw - Kontrol &amp; Status"
        Width="640"
        Height="560"
        ResizeMode="CanMinimize"
        WindowStartupLocation="CenterScreen"
        Background="#041B11"
        Foreground="#F8F5EE"
        FontFamily="Segoe UI">
  <Grid Margin="22">
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto"/>
      <RowDefinition Height="Auto"/>
      <RowDefinition Height="Auto"/>
      <RowDefinition Height="*"/>
      <RowDefinition Height="Auto"/>
    </Grid.RowDefinitions>

    <!-- Header -->
    <Grid Grid.Row="0" Margin="0,0,0,16">
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="Auto"/>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="Auto"/>
      </Grid.ColumnDefinitions>
      <Border Grid.Column="0" Width="54" Height="54" CornerRadius="12" Background="#0A2E1E" BorderBrush="#40D4AF37" BorderThickness="1.5" Padding="5" Margin="0,0,14,0">
        <Image x:Name="LogoImage" Stretch="Uniform"/>
      </Border>
      <StackPanel Grid.Column="1" VerticalAlignment="Center">
        <TextBlock Text="LumaDraw" FontSize="24" FontWeight="Bold" Foreground="#F3E5AB"/>
        <TextBlock Text="Golf &amp; Ballroom Lucky Draw Launcher" FontSize="13" Foreground="#A9C7B7"/>
      </StackPanel>
      <Border x:Name="StatusPill" Grid.Column="2" VerticalAlignment="Center" CornerRadius="14" Padding="14,7" Background="#2A1215" BorderBrush="#88F43F5E" BorderThickness="1">
        <TextBlock x:Name="StatusPillText" Text="MEMERIKSA..." FontSize="13" FontWeight="Bold" Foreground="#FDA4AF"/>
      </Border>
    </Grid>

    <!-- Status Summary Card -->
    <Border Grid.Row="1" Background="#09271A" BorderBrush="#33D4AF37" BorderThickness="1" CornerRadius="12" Padding="16" Margin="0,0,0,16">
      <StackPanel>
        <TextBlock x:Name="StatusDetailText" Text="Mengecek status server..." FontSize="14" FontWeight="SemiBold" Foreground="#F8F5EE" TextWrapping="Wrap"/>
        <TextBlock x:Name="UrlInfoText" Text="Console: $appUrl   |   Viewer: $viewerUrl" FontSize="12.5" Foreground="#94B5A3" Margin="0,6,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- Primary & Secondary Controls -->
    <Grid Grid.Row="2" Margin="0,0,0,14">
      <Grid.RowDefinitions>
        <RowDefinition Height="Auto"/>
        <RowDefinition Height="Auto"/>
        <RowDefinition Height="Auto"/>
      </Grid.RowDefinitions>
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="12"/>
        <ColumnDefinition Width="*"/>
      </Grid.ColumnDefinitions>

      <Border Grid.Row="0" Grid.Column="0" CornerRadius="10" Background="#D4AF37" Margin="0,0,0,10">
        <Button x:Name="BtnOpenOperator" Content="Buka Console Operator" Height="44" Background="Transparent" BorderThickness="0" Foreground="#041B11" FontWeight="Bold" FontSize="14" Cursor="Hand"/>
      </Border>
      <Border Grid.Row="0" Grid.Column="2" CornerRadius="10" Background="#0E3B27" BorderBrush="#55D4AF37" BorderThickness="1" Margin="0,0,0,10">
        <Button x:Name="BtnOpenViewer" Content="Buka Layar Viewer 2" Height="44" Background="Transparent" BorderThickness="0" Foreground="#F3E5AB" FontWeight="SemiBold" FontSize="14" Cursor="Hand"/>
      </Border>

      <Border Grid.Row="1" Grid.Column="0" CornerRadius="10" Background="#14532D" BorderBrush="#4434D399" BorderThickness="1" Margin="0,0,0,10">
        <Button x:Name="BtnStart" Content="Nyalakan Server (Start)" Height="42" Background="Transparent" BorderThickness="0" Foreground="#DCFCE7" FontWeight="SemiBold" FontSize="13.5" Cursor="Hand"/>
      </Border>
      <Border Grid.Row="1" Grid.Column="2" CornerRadius="10" Background="#4C1D24" BorderBrush="#66FB7185" BorderThickness="1" Margin="0,0,0,10">
        <Button x:Name="BtnStop" Content="Matikan Server (Stop)" Height="42" Background="Transparent" BorderThickness="0" Foreground="#FFE4E6" FontWeight="SemiBold" FontSize="13.5" Cursor="Hand"/>
      </Border>

      <Border Grid.Row="2" Grid.Column="0" Grid.ColumnSpan="3" CornerRadius="10" Background="#0C3121" BorderBrush="#33FFFFFF" BorderThickness="1">
        <Button x:Name="BtnUpdate" Content="Update &amp; Rebuild dari Git" Height="40" Background="Transparent" BorderThickness="0" Foreground="#E2E8F0" FontWeight="SemiBold" FontSize="13.5" Cursor="Hand"/>
      </Border>
    </Grid>

    <!-- Live Output Log -->
    <Border Grid.Row="3" Background="#03120B" BorderBrush="#22FFFFFF" BorderThickness="1" CornerRadius="10" Padding="12">
      <TextBox x:Name="LogBox" Background="Transparent" BorderThickness="0" Foreground="#CBD5E1" FontFamily="Consolas" FontSize="12.5" IsReadOnly="True" TextWrapping="Wrap" VerticalScrollBarVisibility="Auto" Text="Siap. Server tetap berjalan di background meski jendela ini ditutup."/>
    </Border>

    <!-- Footer -->
    <Grid Grid.Row="4" Margin="0,14,0,0">
      <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*"/>
        <ColumnDefinition Width="Auto"/>
      </Grid.ColumnDefinitions>
      <TextBlock x:Name="BusyHintText" Grid.Column="0" VerticalAlignment="Center" Text="Menutup jendela ini tidak mematikan server." FontSize="12.5" Foreground="#89A898"/>
      <Border Grid.Column="1" CornerRadius="8" Background="#1E293B" BorderBrush="#33FFFFFF" BorderThickness="1">
        <Button x:Name="BtnClose" Content="Tutup Jendela" Width="130" Height="38" Background="Transparent" BorderThickness="0" Foreground="#F8FAFC" FontWeight="SemiBold" FontSize="13" Cursor="Hand"/>
      </Border>
    </Grid>
  </Grid>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader $xaml
$window = [Windows.Markup.XamlReader]::Load($reader)

$logoImg = $window.FindName('LogoImage')
$statusPill = $window.FindName('StatusPill')
$statusPillText = $window.FindName('StatusPillText')
$statusDetailText = $window.FindName('StatusDetailText')
$btnOpenOperator = $window.FindName('BtnOpenOperator')
$btnOpenViewer = $window.FindName('BtnOpenViewer')
$btnStart = $window.FindName('BtnStart')
$btnStop = $window.FindName('BtnStop')
$btnUpdate = $window.FindName('BtnUpdate')
$btnClose = $window.FindName('BtnClose')
$logBox = $window.FindName('LogBox')
$busyHintText = $window.FindName('BusyHintText')

# Load crisp LumaDraw PNG icon into both Window titlebar/taskbar and header image
$pngIcon = Join-Path $repoDir 'public\lumadrawlogo.png'
if (Test-Path $pngIcon) {
  try {
    $bmp = New-Object System.Windows.Media.Imaging.BitmapImage
    $bmp.BeginInit()
    $bmp.UriSource = New-Object System.Uri($pngIcon)
    $bmp.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $bmp.EndInit()
    $window.Icon = $bmp
    $logoImg.Source = $bmp
  } catch {}
}

$brushConverter = New-Object System.Windows.Media.BrushConverter
function New-Brush([string]$hex) {
  return $brushConverter.ConvertFromString($hex)
}

function Get-LumaStatus {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $dockerState = & docker inspect -f '{{.State.Running}}' lumadraw-app 2>$null
    if ($LASTEXITCODE -eq 0 -and "$dockerState".Trim() -eq 'true') {
      return @{ Running = $true; Mode = 'Docker' }
    }
  } catch {} finally {
    $ErrorActionPreference = $prevPref
  }

  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect('127.0.0.1', $port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(250, $false)
    if ($ok -and $tcp.Connected) {
      $tcp.Close()
      return @{ Running = $true; Mode = 'Node.js / Lokal' }
    }
    $tcp.Close()
  } catch {}

  return @{ Running = $false; Mode = 'Mati' }
}

$script:activeProc = $null
$script:activeAction = ''
$script:openUrlOnSuccess = $null

function Set-UiBusy([bool]$busy, [string]$hint = '') {
  $btnStart.IsEnabled = -not $busy
  $btnStop.IsEnabled = -not $busy
  $btnUpdate.IsEnabled = -not $busy
  $btnOpenOperator.IsEnabled = -not $busy
  $btnOpenViewer.IsEnabled = -not $busy
  if ($hint) {
    $busyHintText.Text = $hint
  } elseif ($busy) {
    $busyHintText.Text = 'Sedang memproses...'
  } else {
    $busyHintText.Text = 'Menutup jendela ini tidak mematikan server.'
  }
}

function Refresh-StatusUi {
  $st = Get-LumaStatus
  if ($st.Running) {
    $statusPill.Background = New-Brush '#064E3B'
    $statusPill.BorderBrush = New-Brush '#34D399'
    $statusPillText.Foreground = New-Brush '#A7F3D0'
    $statusPillText.Text = "AKTIF ($($st.Mode))"
    $statusDetailText.Text = "Server berjalan normal melalui $($st.Mode) pada port $port."
  } else {
    $statusPill.Background = New-Brush '#2A1215'
    $statusPill.BorderBrush = New-Brush '#FB7185'
    $statusPillText.Foreground = New-Brush '#FDA4AF'
    $statusPillText.Text = 'MATI'
    $statusDetailText.Text = 'Server belum aktif. Klik Nyalakan Server atau Buka Console untuk memulai.'
  }
  return $st
}

$procTimer = New-Object System.Windows.Threading.DispatcherTimer
$procTimer.Interval = [TimeSpan]::FromMilliseconds(350)
$procTimer.Add_Tick({
  if ($null -eq $script:activeProc) { return }
  if (-not $script:activeProc.HasExited) {
    if (Test-Path $logFile) {
      try {
        $txt = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
        if ($txt) {
          $logBox.Text = $txt.Trim()
          $logBox.ScrollToEnd()
        }
      } catch {}
    }
    return
  }

  $exitCode = $script:activeProc.ExitCode
  $actionName = $script:activeAction
  $pendingUrl = $script:openUrlOnSuccess
  $script:activeProc = $null
  $script:activeAction = ''
  $script:openUrlOnSuccess = $null
  $procTimer.Stop()

  if (Test-Path $logFile) {
    try {
      $txt = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
      if ($txt) {
        $logBox.Text = $txt.Trim()
        $logBox.ScrollToEnd()
      }
    } catch {}
  }

  Set-UiBusy $false
  $st = Refresh-StatusUi

  if ($exitCode -eq 0 -and $pendingUrl -and $st.Running) {
    Start-Process $pendingUrl
  } elseif ($exitCode -ne 0) {
    $statusDetailText.Text = "Aksi $actionName selesai dengan kode error ($exitCode). Lihat log di bawah."
  }
})

function Start-BgCommand([string]$actionName, [string]$cmdLine, [string]$openUrlAfter = $null) {
  if ($null -ne $script:activeProc) { return }
  Set-UiBusy $true "Menjalankan $actionName..."
  $logBox.Text = ">> $actionName..."
  $script:activeAction = $actionName
  $script:openUrlOnSuccess = $openUrlAfter
  Remove-Item -Force -ErrorAction SilentlyContinue $logFile

  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'cmd.exe'
  $psi.Arguments = "/c `"$cmdLine > `"$logFile`" 2>&1`""
  $psi.WorkingDirectory = $repoDir
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true

  $script:activeProc = [System.Diagnostics.Process]::Start($psi)
  $procTimer.Start()
}

$btnOpenOperator.Add_Click({
  $st = Get-LumaStatus
  if ($st.Running) {
    Start-Process $appUrl
  } else {
    Start-BgCommand 'Nyalakan Server' 'call scripts\windows\start.bat --no-open --bg' $appUrl
  }
})

$btnOpenViewer.Add_Click({
  $st = Get-LumaStatus
  if ($st.Running) {
    Start-Process $viewerUrl
  } else {
    Start-BgCommand 'Nyalakan Server' 'call scripts\windows\start.bat --no-open --bg' $viewerUrl
  }
})

$btnStart.Add_Click({
  $st = Get-LumaStatus
  if ($st.Running) {
    Refresh-StatusUi | Out-Null
    $logBox.Text = "Server sudah AKTIF ($($st.Mode)) di $appUrl - tidak membuka tab browser baru."
  } else {
    Start-BgCommand 'Nyalakan Server' 'call scripts\windows\start.bat --no-open --bg' $appUrl
  }
})

$btnStop.Add_Click({
  $st = Get-LumaStatus
  if (-not $st.Running) {
    Refresh-StatusUi | Out-Null
    $logBox.Text = 'Server sudah dalam keadaan MATI.'
  } else {
    Start-BgCommand 'Matikan Server' 'call scripts\windows\stop.bat --no-pause'
  }
})

$btnUpdate.Add_Click({
  Start-BgCommand 'Update & Rebuild' 'call scripts\windows\update.bat --no-pause'
})

$btnClose.Add_Click({
  $window.Close()
})

$window.Add_ContentRendered({
  $st = Refresh-StatusUi
  # Only auto-start & open browser when currently MATI; if already AKTIF, stay on menu without opening browser
  if (-not $st.Running) {
    Start-BgCommand 'Auto-Start LumaDraw' 'call scripts\windows\start.bat --no-open --bg' $appUrl
  }
})

[void]$window.ShowDialog()

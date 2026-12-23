using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

namespace LumaDrawLauncher
{
    public class DarkButton : Button
    {
        public Color ActiveBackColor { get; set; }
        public Color ActiveForeColor { get; set; }

        public DarkButton()
        {
            this.SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
        }

        protected override void OnPaint(PaintEventArgs pevent)
        {
            Graphics g = pevent.Graphics;
            Rectangle rect = new Rectangle(0, 0, this.Width, this.Height);

            Color bg = this.ActiveBackColor.IsEmpty ? this.BackColor : this.ActiveBackColor;
            Color fg = this.ActiveForeColor.IsEmpty ? this.ForeColor : this.ActiveForeColor;

            if (!this.Enabled)
            {
                bg = Color.FromArgb(
                    Math.Max(10, bg.R / 2),
                    Math.Max(20, bg.G / 2),
                    Math.Max(15, bg.B / 2));
                fg = Color.FromArgb(148, 163, 184);
            }
            else if (this.ClientRectangle.Contains(this.PointToClient(Cursor.Position)))
            {
                bg = ControlPaint.Light(bg, 0.14f);
            }

            using (SolidBrush bgBrush = new SolidBrush(bg))
            {
                g.FillRectangle(bgBrush, rect);
            }

            using (Pen borderPen = new Pen(Color.FromArgb(55, 212, 175, 55), 1))
            {
                g.DrawRectangle(borderPen, 0, 0, this.Width - 1, this.Height - 1);
            }

            TextRenderer.DrawText(
                g,
                this.Text,
                this.Font,
                rect,
                fg,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
        }
    }

    public class MainForm : Form
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        private readonly string repoDir;
        private readonly int port;
        private readonly string appUrl;
        private readonly string viewerUrl;
        private readonly string versionBadge;
        private readonly string logFile;

        private Label statusBadge;
        private Label statusDetail;
        private DarkButton btnOperator;
        private DarkButton btnViewer;
        private DarkButton btnStart;
        private DarkButton btnStop;
        private DarkButton btnUpdate;
        private DarkButton btnClose;
        private TextBox logBox;
        private Label hintLabel;

        private Process activeProc;
        private string activeAction;
        private string pendingUrl;
        private Timer pollTimer;

        public MainForm(string baseDir)
        {
            this.repoDir = baseDir;
            this.port = ReadPortFromEnv(baseDir);
            this.appUrl = "http://localhost:" + this.port;
            this.viewerUrl = "http://localhost:" + this.port + "/?view=stage";
            this.versionBadge = ReadAppVersionBadge(baseDir);
            this.logFile = Path.Combine(Path.GetTempPath(), "lumadraw-launcher.log");

            InitializeUi();
        }

        private static string ReadAppVersionBadge(string baseDir)
        {
            string ver = "1.3.0";
            try
            {
                string pkgPath = Path.Combine(baseDir, "package.json");
                if (File.Exists(pkgPath))
                {
                    foreach (string rawLine in File.ReadAllLines(pkgPath))
                    {
                        string trimmed = rawLine.Trim();
                        if (trimmed.StartsWith("\"version\"", StringComparison.OrdinalIgnoreCase))
                        {
                            int colon = trimmed.IndexOf(':');
                            if (colon > 0)
                            {
                                string v = trimmed.Substring(colon + 1).Trim().Trim(',', '"');
                                if (!string.IsNullOrEmpty(v)) ver = v;
                            }
                            break;
                        }
                    }
                }
            }
            catch { }

            string rev = "";
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo("git", "rev-parse --short HEAD");
                psi.WorkingDirectory = baseDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                using (Process p = Process.Start(psi))
                {
                    string outRev = p.StandardOutput.ReadToEnd().Trim();
                    p.WaitForExit(1000);
                    if (p.ExitCode == 0 && !string.IsNullOrEmpty(outRev)) rev = outRev;
                }
            }
            catch { }

            return string.IsNullOrEmpty(rev) ? "v" + ver : "v" + ver + " (" + rev + ")";
        }

        private static int ReadPortFromEnv(string baseDir)
        {
            int p = 8080;
            try
            {
                string envPath = Path.Combine(baseDir, ".env");
                if (File.Exists(envPath))
                {
                    foreach (string rawLine in File.ReadAllLines(envPath))
                    {
                        string line = rawLine.Trim();
                        if (line.StartsWith("PORT=", StringComparison.OrdinalIgnoreCase))
                        {
                            string val = line.Substring(5).Trim().Trim('"').Trim('\'');
                            int parsed;
                            if (int.TryParse(val, out parsed) && parsed > 0)
                            {
                                p = parsed;
                            }
                        }
                    }
                }
            }
            catch { }
            return p;
        }

        private void InitializeUi()
        {
            Color bgDark = Color.FromArgb(4, 27, 17);
            Color cardBg = Color.FromArgb(9, 39, 26);
            Color gold = Color.FromArgb(212, 175, 55);
            Color goldLight = Color.FromArgb(243, 229, 171);
            Color textLight = Color.FromArgb(248, 245, 238);
            Color textMuted = Color.FromArgb(169, 199, 183);

            this.SuspendLayout();
            this.Text = "LumaDraw " + this.versionBadge + " - Kontrol & Status Server";
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.AutoScaleDimensions = new SizeF(96F, 96F);
            this.AutoScaleMode = AutoScaleMode.Dpi;
            this.Font = new Font("Segoe UI", 10F, FontStyle.Regular);
            this.ClientSize = new Size(620, 520);
            this.BackColor = bgDark;
            this.ForeColor = textLight;

            try
            {
                Icon exeIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
                if (exeIcon != null)
                {
                    this.Icon = exeIcon;
                }
                else
                {
                    string icoPath = Path.Combine(this.repoDir, "public", "lumadrawlogo.ico");
                    if (File.Exists(icoPath)) this.Icon = new Icon(icoPath);
                }
            }
            catch { }

            PictureBox logoBox = new PictureBox();
            logoBox.Location = new Point(22, 18);
            logoBox.Size = new Size(54, 54);
            logoBox.SizeMode = PictureBoxSizeMode.Zoom;
            logoBox.BackColor = Color.FromArgb(10, 46, 30);
            try
            {
                string pngPath = Path.Combine(this.repoDir, "public", "lumadrawlogo.png");
                if (File.Exists(pngPath))
                {
                    using (FileStream fs = new FileStream(pngPath, FileMode.Open, FileAccess.Read))
                    {
                        logoBox.Image = Image.FromStream(fs);
                    }
                }
            }
            catch { }

            Label titleLbl = new Label();
            titleLbl.Text = "LumaDraw";
            titleLbl.Font = new Font("Segoe UI", 18F, FontStyle.Bold);
            titleLbl.ForeColor = goldLight;
            titleLbl.Location = new Point(88, 16);
            titleLbl.AutoSize = true;

            Label subLbl = new Label();
            subLbl.Text = "Golf & Ballroom Lucky Draw - " + this.versionBadge;
            subLbl.Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
            subLbl.ForeColor = textMuted;
            subLbl.Location = new Point(90, 50);
            subLbl.AutoSize = true;

            statusBadge = new Label();
            statusBadge.Text = "MEMERIKSA...";
            statusBadge.Font = new Font("Segoe UI", 9.5F, FontStyle.Bold);
            statusBadge.TextAlign = ContentAlignment.MiddleCenter;
            statusBadge.Location = new Point(445, 28);
            statusBadge.Size = new Size(153, 32);
            statusBadge.BackColor = Color.FromArgb(42, 18, 21);
            statusBadge.ForeColor = Color.FromArgb(253, 164, 175);

            Panel statusCard = new Panel();
            statusCard.Location = new Point(22, 86);
            statusCard.Size = new Size(576, 68);
            statusCard.BackColor = cardBg;

            statusDetail = new Label();
            statusDetail.Text = "Mengecek status server...";
            statusDetail.Font = new Font("Segoe UI", 10.5F, FontStyle.Bold);
            statusDetail.ForeColor = textLight;
            statusDetail.Location = new Point(14, 10);
            statusDetail.Size = new Size(548, 24);

            Label urlLbl = new Label();
            urlLbl.Text = "Console: " + this.appUrl + "   |   Viewer: " + this.viewerUrl;
            urlLbl.Font = new Font("Segoe UI", 9F, FontStyle.Regular);
            urlLbl.ForeColor = textMuted;
            urlLbl.Location = new Point(14, 38);
            urlLbl.Size = new Size(548, 20);

            statusCard.Controls.Add(statusDetail);
            statusCard.Controls.Add(urlLbl);

            btnOperator = CreateStyledButton("Buka Console Operator", new Point(22, 168), new Size(282, 42), gold, bgDark, true);
            btnViewer = CreateStyledButton("Buka Layar Viewer 2", new Point(316, 168), new Size(282, 42), Color.FromArgb(14, 59, 39), goldLight, false);
            btnStart = CreateStyledButton("Nyalakan Server (Start)", new Point(22, 220), new Size(282, 38), Color.FromArgb(20, 83, 45), Color.FromArgb(220, 252, 231), false);
            btnStop = CreateStyledButton("Matikan Server (Stop)", new Point(316, 220), new Size(282, 38), Color.FromArgb(76, 29, 36), Color.FromArgb(255, 228, 230), false);
            btnUpdate = CreateStyledButton("Update & Rebuild dari Git", new Point(22, 268), new Size(576, 36), Color.FromArgb(12, 49, 33), Color.FromArgb(226, 232, 240), false);

            logBox = new TextBox();
            logBox.Location = new Point(22, 316);
            logBox.Size = new Size(576, 142);
            logBox.Multiline = true;
            logBox.ReadOnly = true;
            logBox.ScrollBars = ScrollBars.Vertical;
            logBox.BackColor = Color.FromArgb(3, 18, 11);
            logBox.ForeColor = Color.FromArgb(203, 213, 225);
            logBox.BorderStyle = BorderStyle.FixedSingle;
            logBox.Font = new Font("Consolas", 9.5F, FontStyle.Regular);
            logBox.Text = "Siap. Server tetap berjalan di background meski jendela ini ditutup.";

            hintLabel = new Label();
            hintLabel.Text = "Menutup jendela ini tidak mematikan server.";
            hintLabel.Font = new Font("Segoe UI", 9F, FontStyle.Regular);
            hintLabel.ForeColor = textMuted;
            hintLabel.Location = new Point(22, 476);
            hintLabel.Size = new Size(430, 22);

            btnClose = CreateStyledButton("Tutup Jendela", new Point(468, 468), new Size(130, 34), Color.FromArgb(30, 41, 59), Color.White, false);

            this.Controls.Add(logoBox);
            this.Controls.Add(titleLbl);
            this.Controls.Add(subLbl);
            this.Controls.Add(statusBadge);
            this.Controls.Add(statusCard);
            this.Controls.Add(btnOperator);
            this.Controls.Add(btnViewer);
            this.Controls.Add(btnStart);
            this.Controls.Add(btnStop);
            this.Controls.Add(btnUpdate);
            this.Controls.Add(logBox);
            this.Controls.Add(hintLabel);
            this.Controls.Add(btnClose);
            this.ResumeLayout(false);
            this.PerformLayout();

            pollTimer = new Timer();
            pollTimer.Interval = 350;
            pollTimer.Tick += PollTimer_Tick;

            btnOperator.Click += delegate(object s, EventArgs e)
            {
                string mode;
                if (IsServerRunning(out mode)) OpenBrowser(this.appUrl);
                else RunCommandAsync("Nyalakan Server", "call scripts\\windows\\start.bat --no-open --bg", this.appUrl);
            };

            btnViewer.Click += delegate(object s, EventArgs e)
            {
                string mode;
                if (IsServerRunning(out mode)) OpenBrowser(this.viewerUrl);
                else RunCommandAsync("Nyalakan Server", "call scripts\\windows\\start.bat --no-open --bg", this.viewerUrl);
            };

            btnStart.Click += delegate(object s, EventArgs e)
            {
                string mode;
                if (IsServerRunning(out mode))
                {
                    RefreshStatus();
                    logBox.Text = "Server sudah AKTIF (" + mode + ") di " + this.appUrl + " - tidak membuka tab browser baru.";
                }
                else
                {
                    RunCommandAsync("Nyalakan Server", "call scripts\\windows\\start.bat --no-open --bg", this.appUrl);
                }
            };

            btnStop.Click += delegate(object s, EventArgs e)
            {
                string mode;
                if (!IsServerRunning(out mode))
                {
                    RefreshStatus();
                    logBox.Text = "Server sudah dalam keadaan MATI.";
                }
                else
                {
                    RunCommandAsync("Matikan Server", "call scripts\\windows\\stop.bat --no-pause", null);
                }
            };

            btnUpdate.Click += delegate(object s, EventArgs e)
            {
                RunCommandAsync("Update & Rebuild", "call scripts\\windows\\update.bat --no-pause", null);
            };

            btnClose.Click += delegate(object s, EventArgs e)
            {
                this.Close();
            };

            this.Shown += delegate(object s, EventArgs e)
            {
                RebuildStaleLauncherInBackground();
                string mode;
                bool running = RefreshStatus(out mode);
                // Only auto-start & open browser when currently MATI; if already AKTIF, stay on menu cleanly
                if (!running)
                {
                    RunCommandAsync("Auto-Start LumaDraw", "call scripts\\windows\\start.bat --no-open --bg", this.appUrl);
                }
            };
        }

        private void RebuildStaleLauncherInBackground()
        {
            try
            {
                string exePath = Application.ExecutablePath;
                string newExe = Path.Combine(this.repoDir, "LumaDrawLauncher.new.exe");
                string csPath = Path.Combine(this.repoDir, "scripts", "windows", "LumaDrawLauncher.cs");
                string icoPath = Path.Combine(this.repoDir, "public", "lumadrawlogo.ico");
                if (!File.Exists(csPath) || File.Exists(newExe)) return;

                DateTime exeTime = File.GetLastWriteTimeUtc(exePath);
                bool stale = File.GetLastWriteTimeUtc(csPath) > exeTime ||
                             (File.Exists(icoPath) && File.GetLastWriteTimeUtc(icoPath) > exeTime);
                if (!stale) return;

                string winDir = Environment.GetFolderPath(Environment.SpecialFolder.Windows);
                string csc64 = Path.Combine(winDir, "Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe");
                string csc32 = Path.Combine(winDir, "Microsoft.NET\\Framework\\v4.0.30319\\csc.exe");
                string csc = File.Exists(csc64) ? csc64 : (File.Exists(csc32) ? csc32 : null);
                if (string.IsNullOrEmpty(csc)) return;

                string iconArg = File.Exists(icoPath) ? " /win32icon:\"" + icoPath + "\"" : "";
                string args = "/nologo /target:winexe /optimize+" + iconArg +
                              " /out:\"" + newExe + "\" /reference:System.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll \"" + csPath + "\"";
                ProcessStartInfo psi = new ProcessStartInfo(csc, args);
                psi.WorkingDirectory = this.repoDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                Process.Start(psi);
            }
            catch { }
        }

        private static DarkButton CreateStyledButton(string text, Point loc, Size size, Color bg, Color fg, bool bold)
        {
            DarkButton btn = new DarkButton();
            btn.Text = text;
            btn.Location = loc;
            btn.Size = size;
            btn.BackColor = bg;
            btn.ForeColor = fg;
            btn.ActiveBackColor = bg;
            btn.ActiveForeColor = fg;
            btn.FlatStyle = FlatStyle.Flat;
            btn.FlatAppearance.BorderSize = 0;
            btn.Cursor = Cursors.Hand;
            btn.Font = new Font("Segoe UI", 10F, bold ? FontStyle.Bold : FontStyle.Regular);
            return btn;
        }

        private bool IsServerRunning(out string mode)
        {
            mode = "Mati";
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo("docker", "inspect -f \"{{.State.Running}}\" lumadraw-app");
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                using (Process p = Process.Start(psi))
                {
                    string outTxt = p.StandardOutput.ReadToEnd().Trim();
                    p.WaitForExit(1500);
                    if (p.ExitCode == 0 && outTxt.Equals("true", StringComparison.OrdinalIgnoreCase))
                    {
                        mode = "Docker";
                        return true;
                    }
                }
            }
            catch { }

            try
            {
                using (TcpClient tcp = new TcpClient())
                {
                    IAsyncResult iar = tcp.BeginConnect("127.0.0.1", this.port, null, null);
                    bool ok = iar.AsyncWaitHandle.WaitOne(250, false);
                    if (ok && tcp.Connected)
                    {
                        mode = "Node.js / Lokal";
                        return true;
                    }
                }
            }
            catch { }

            return false;
        }

        private bool RefreshStatus()
        {
            string mode;
            return RefreshStatus(out mode);
        }

        private bool RefreshStatus(out string mode)
        {
            bool running = IsServerRunning(out mode);
            if (running)
            {
                statusBadge.Text = "AKTIF (" + mode + ")";
                statusBadge.BackColor = Color.FromArgb(6, 78, 59);
                statusBadge.ForeColor = Color.FromArgb(167, 243, 208);
                statusDetail.Text = "Server berjalan normal melalui " + mode + " pada port " + this.port + ".";
            }
            else
            {
                statusBadge.Text = "MATI";
                statusBadge.BackColor = Color.FromArgb(42, 18, 21);
                statusBadge.ForeColor = Color.FromArgb(253, 164, 175);
                statusDetail.Text = "Server belum aktif. Klik Nyalakan Server atau Buka Console untuk memulai.";
            }
            return running;
        }

        private void SetUiBusy(bool busy, string hint)
        {
            btnOperator.Enabled = !busy;
            btnViewer.Enabled = !busy;
            btnStart.Enabled = !busy;
            btnStop.Enabled = !busy;
            btnUpdate.Enabled = !busy;
            hintLabel.Text = string.IsNullOrEmpty(hint)
                ? "Menutup jendela ini tidak mematikan server."
                : hint;
        }

        private void RunCommandAsync(string actionName, string cmdLine, string urlAfter)
        {
            if (activeProc != null) return;
            SetUiBusy(true, "Menjalankan " + actionName + "...");
            logBox.Text = ">> " + actionName + "...";
            activeAction = actionName;
            pendingUrl = urlAfter;

            try { if (File.Exists(logFile)) File.Delete(logFile); } catch { }

            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = "cmd.exe";
            psi.Arguments = "/c \"" + cmdLine + " > \"" + logFile + "\" 2>&1\"";
            psi.WorkingDirectory = this.repoDir;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;

            activeProc = Process.Start(psi);
            pollTimer.Start();
        }

        private void PollTimer_Tick(object sender, EventArgs e)
        {
            if (activeProc == null) return;

            ReadLogIntoBox();

            if (!activeProc.HasExited) return;

            int exitCode = activeProc.ExitCode;
            string actionName = activeAction;
            string urlToOpen = pendingUrl;

            activeProc.Dispose();
            activeProc = null;
            activeAction = null;
            pendingUrl = null;
            pollTimer.Stop();

            ReadLogIntoBox();
            SetUiBusy(false, null);

            string mode;
            bool running = RefreshStatus(out mode);
            if (exitCode == 0 && !string.IsNullOrEmpty(urlToOpen) && running)
            {
                OpenBrowser(urlToOpen);
            }
            else if (exitCode != 0)
            {
                statusDetail.Text = "Aksi " + actionName + " selesai dengan error (" + exitCode + "). Lihat log di bawah.";
            }
        }

        private void ReadLogIntoBox()
        {
            try
            {
                if (!File.Exists(logFile)) return;
                using (FileStream fs = new FileStream(logFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                using (StreamReader sr = new StreamReader(fs, Encoding.Default))
                {
                    string txt = sr.ReadToEnd().Trim();
                    if (!string.IsNullOrEmpty(txt) && txt != logBox.Text)
                    {
                        logBox.Text = txt;
                        logBox.SelectionStart = logBox.TextLength;
                        logBox.ScrollToCaret();
                    }
                }
            }
            catch { }
        }

        private static void OpenBrowser(string url)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo(url);
                psi.UseShellExecute = true;
                Process.Start(psi);
            }
            catch { }
        }

        [STAThread]
        public static void Main()
        {
            try { SetProcessDPIAware(); } catch { }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            Application.Run(new MainForm(baseDir));

            try
            {
                string newExe = Path.Combine(baseDir, "LumaDrawLauncher.new.exe");
                string curExe = Path.Combine(baseDir, "LumaDrawLauncher.exe");
                if (File.Exists(newExe))
                {
                    ProcessStartInfo swapPsi = new ProcessStartInfo("cmd.exe",
                        "/c ping -n 2 127.0.0.1 >nul & move /y \"" + newExe + "\" \"" + curExe + "\" >nul 2>&1 & ie4uinit.exe -show >nul 2>&1");
                    swapPsi.CreateNoWindow = true;
                    swapPsi.UseShellExecute = false;
                    Process.Start(swapPsi);
                }
            }
            catch { }
        }
    }
}

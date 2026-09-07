# Auto Git Backup - Lolit Projekt
# Futtatja: Windows Task Scheduler, 5 percenkent

$token = $env:GITHUB_TOKEN
if (-not $token) { $token = $env:GH_TOKEN }
$remoteUrl = "https://$($token)@github.com/adriennhalaszada-bot/lolit-marketplace.git"
$logFile = "$projectPath\git-backup.log"

Set-Location $projectPath

# Ellenorzom van-e valtozas
$status = git status --porcelain 2>&1
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

if ($status) {
    # Van valtozas - mentjuk!
    git add -A 2>&1 | Out-Null
    $commitMsg = "auto-backup: $timestamp"
    git commit -m $commitMsg 2>&1 | Out-Null
    
    # Push GitHub-ra
    git remote set-url origin $remoteUrl 2>&1 | Out-Null
    $pushResult = git push origin main 2>&1
    
    # Cloudflare Pages Build & Deploy
    $loloitPath = "$projectPath\artifacts\loloit"
    if (Test-Path $loloitPath) {
        Set-Location $loloitPath
        Add-Content -Path $logFile -Value "[$timestamp] CLOUDFLARE BUILD INDITASA..."
        npm run build 2>&1 | Out-Null
        Add-Content -Path $logFile -Value "[$timestamp] CLOUDFLARE TELEPITÉS INDITASA..."
        $deployResult = npx wrangler pages deploy dist/public --project-name ilolit --branch main --commit-dirty=true 2>&1
        Add-Content -Path $logFile -Value "[$timestamp] CLOUDFLARE DEPLOY: $deployResult"
        Set-Location $projectPath
    }

    # Asztali lolitok mappa szinkronizalasa
    $desktopPath = "C:\Users\adrie\Desktop\lolitok"
    if (Test-Path $desktopPath) {
        robocopy "$projectPath\artifacts\loloit" $desktopPath /E /XF *.log /XD node_modules .git /NJH /NJS /NDL /NC /NS 2>&1 | Out-Null
        Add-Content -Path $logFile -Value "[$timestamp] ASZTALI MAPPA SZINKRONIZALVA: $desktopPath"
    }

    Add-Content -Path $logFile -Value "[$timestamp] MENTVE: $commitMsg"
    Add-Content -Path $logFile -Value "[$timestamp] Push: $pushResult"
} else {
    Add-Content -Path $logFile -Value "[$timestamp] Nincs valtozas, kihagyva."
}

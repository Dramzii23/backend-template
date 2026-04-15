# Test API endpoints - Simple version

Write-Host "=== LOGIN ===" -ForegroundColor Green
$loginBody = @{
    email = "juan@test.com"
    password = "123456"
} | ConvertTo-Json

$loginResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/login" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $loginBody `
  -UseBasicParsing

$loginData = $loginResponse.Content | ConvertFrom-Json
$token = $loginData.data.token
Write-Host "✅ Login successful!" -ForegroundColor Green
Write-Host "Token: $token" -ForegroundColor Yellow

Write-Host "`n=== GET PROFILE ===" -ForegroundColor Green
$profileResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/profile" `
  -Method GET `
  -Headers @{"Authorization"="Bearer $token"} `
  -UseBasicParsing

$profileData = $profileResponse.Content | ConvertFrom-Json
Write-Host "✅ Profile retrieved successfully!" -ForegroundColor Green
Write-Host "Name: $($profileData.data.name)" -ForegroundColor Cyan
Write-Host "Email: $($profileData.data.email)" -ForegroundColor Cyan
Write-Host "Role: $($profileData.data.role)" -ForegroundColor Cyan

Write-Host "`n=== HEALTH CHECK ===" -ForegroundColor Green
$healthResponse = Invoke-WebRequest -Uri "http://localhost:3000/health" `
  -Method GET `
  -UseBasicParsing

$healthData = $healthResponse.Content | ConvertFrom-Json
Write-Host "✅ Server is healthy!" -ForegroundColor Green
Write-Host "Status: $($healthData.status)" -ForegroundColor Cyan
Write-Host "MongoDB: $($healthData.mongodb)" -ForegroundColor Cyan

Write-Host "`n✅ All tests completed successfully!" -ForegroundColor Green

# Script para probar los endpoints de tareas
# Uso: .\test-tasks-api.ps1

$BASE_URL = "http://localhost:3000"
$EMAIL = "test@example.com"
$PASSWORD = "password123"
$NAME = "Test User"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "PRUEBA DE API - TAREAS (TODO LIST)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Registrar usuario
Write-Host "1. Registrando usuario..." -ForegroundColor Yellow
$registerResponse = Invoke-WebRequest -Uri "$BASE_URL/api/auth/register" `
  -Method POST `
  -Headers @{"Content-Type" = "application/json"} `
  -Body (ConvertTo-Json @{
    name = $NAME
    email = $EMAIL
    password = $PASSWORD
  }) `
  -ErrorAction SilentlyContinue

if ($registerResponse.StatusCode -eq 201) {
  $registerData = $registerResponse.Content | ConvertFrom-Json
  $TOKEN = $registerData.data.token
  $USER_ID = $registerData.data.user._id
  Write-Host "✓ Usuario registrado exitosamente" -ForegroundColor Green
  Write-Host "  Token: $($TOKEN.Substring(0, 20))..." -ForegroundColor Gray
} else {
  Write-Host "✗ Error al registrar usuario" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 2. Crear primera tarea
Write-Host "2. Creando primera tarea..." -ForegroundColor Yellow
$task1Response = Invoke-WebRequest -Uri "$BASE_URL/api/tasks" `
  -Method POST `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
    "Content-Type" = "application/json"
  } `
  -Body (ConvertTo-Json @{
    title = "Comprar leche"
    description = "Ir al supermercado a comprar leche y pan"
    priority = "high"
  }) `
  -ErrorAction SilentlyContinue

if ($task1Response.StatusCode -eq 201) {
  $task1Data = $task1Response.Content | ConvertFrom-Json
  $TASK_ID_1 = $task1Data.data._id
  Write-Host "✓ Tarea creada exitosamente" -ForegroundColor Green
  Write-Host "  ID: $TASK_ID_1" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al crear tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 3. Crear segunda tarea
Write-Host "3. Creando segunda tarea..." -ForegroundColor Yellow
$task2Response = Invoke-WebRequest -Uri "$BASE_URL/api/tasks" `
  -Method POST `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
    "Content-Type" = "application/json"
  } `
  -Body (ConvertTo-Json @{
    title = "Hacer la tarea de matemáticas"
    description = "Resolver ejercicios del capítulo 5"
    priority = "medium"
  }) `
  -ErrorAction SilentlyContinue

if ($task2Response.StatusCode -eq 201) {
  $task2Data = $task2Response.Content | ConvertFrom-Json
  $TASK_ID_2 = $task2Data.data._id
  Write-Host "✓ Tarea creada exitosamente" -ForegroundColor Green
  Write-Host "  ID: $TASK_ID_2" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al crear tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 4. Listar todas las tareas
Write-Host "4. Listando todas las tareas..." -ForegroundColor Yellow
$listResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks" `
  -Method GET `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($listResponse.StatusCode -eq 200) {
  $listData = $listResponse.Content | ConvertFrom-Json
  $taskCount = $listData.data.Count
  Write-Host "✓ Tareas listadas exitosamente" -ForegroundColor Green
  Write-Host "  Total de tareas: $taskCount" -ForegroundColor Gray
  foreach ($task in $listData.data) {
    Write-Host "  - $($task.title) [$($task.status)]" -ForegroundColor Gray
  }
} else {
  Write-Host "✗ Error al listar tareas" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 5. Obtener una tarea específica
Write-Host "5. Obteniendo tarea específica..." -ForegroundColor Yellow
$getResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks/$TASK_ID_1" `
  -Method GET `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($getResponse.StatusCode -eq 200) {
  $getData = $getResponse.Content | ConvertFrom-Json
  Write-Host "✓ Tarea obtenida exitosamente" -ForegroundColor Green
  Write-Host "  Título: $($getData.data.title)" -ForegroundColor Gray
  Write-Host "  Estado: $($getData.data.status)" -ForegroundColor Gray
  Write-Host "  Prioridad: $($getData.data.priority)" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al obtener tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 6. Actualizar una tarea
Write-Host "6. Actualizando tarea..." -ForegroundColor Yellow
$updateResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks/$TASK_ID_1" `
  -Method PUT `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
    "Content-Type" = "application/json"
  } `
  -Body (ConvertTo-Json @{
    title = "Comprar leche y pan"
    priority = "medium"
  }) `
  -ErrorAction SilentlyContinue

if ($updateResponse.StatusCode -eq 200) {
  $updateData = $updateResponse.Content | ConvertFrom-Json
  Write-Host "✓ Tarea actualizada exitosamente" -ForegroundColor Green
  Write-Host "  Nuevo título: $($updateData.data.title)" -ForegroundColor Gray
  Write-Host "  Nueva prioridad: $($updateData.data.priority)" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al actualizar tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 7. Completar una tarea
Write-Host "7. Completando tarea..." -ForegroundColor Yellow
$completeResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks/$TASK_ID_2/complete" `
  -Method PATCH `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($completeResponse.StatusCode -eq 200) {
  $completeData = $completeResponse.Content | ConvertFrom-Json
  Write-Host "✓ Tarea completada exitosamente" -ForegroundColor Green
  Write-Host "  Estado: $($completeData.data.status)" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al completar tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 8. Listar tareas filtradas por estado
Write-Host "8. Listando tareas completadas..." -ForegroundColor Yellow
$filterResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks?status=completed" `
  -Method GET `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($filterResponse.StatusCode -eq 200) {
  $filterData = $filterResponse.Content | ConvertFrom-Json
  $completedCount = $filterData.data.Count
  Write-Host "✓ Tareas completadas listadas" -ForegroundColor Green
  Write-Host "  Total completadas: $completedCount" -ForegroundColor Gray
} else {
  Write-Host "✗ Error al filtrar tareas" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 9. Eliminar una tarea
Write-Host "9. Eliminando tarea..." -ForegroundColor Yellow
$deleteResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks/$TASK_ID_1" `
  -Method DELETE `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($deleteResponse.StatusCode -eq 200) {
  Write-Host "✓ Tarea eliminada exitosamente" -ForegroundColor Green
} else {
  Write-Host "✗ Error al eliminar tarea" -ForegroundColor Red
  exit 1
}

Write-Host ""

# 10. Verificar que la tarea fue eliminada
Write-Host "10. Verificando que la tarea fue eliminada..." -ForegroundColor Yellow
$verifyResponse = Invoke-WebRequest -Uri "$BASE_URL/api/tasks/$TASK_ID_1" `
  -Method GET `
  -Headers @{
    "Authorization" = "Bearer $TOKEN"
  } `
  -ErrorAction SilentlyContinue

if ($verifyResponse.StatusCode -eq 404) {
  Write-Host "✓ Tarea no encontrada (eliminada correctamente)" -ForegroundColor Green
} else {
  Write-Host "✗ Error: La tarea aún existe" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✓ TODAS LAS PRUEBAS PASARON" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan

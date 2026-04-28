# Guia da API de Análise de Poker

Esta API foi desenvolvida para fornecer ferramentas avançadas de análise de poker, integrando o poder da biblioteca **PokerKit** (Python) ao frontend **Next.js**.

## Funcionalidades Principais

1.  **Cálculo de Equidade (Equity):** Calcule as chances de vitória de diferentes ranges em diversas situações de board.
2.  **Análise de Ranges:** Validação e processamento de notações de ranges de poker.
3.  **Processamento de Histórico de Mãos:** Estrutura pronta para importar e analisar mãos de salas como PokerStars.

## Endpoints da API

### 1. Calcular Equidade
- **Endpoint:** `/api/analysis/equity`
- **Método:** `POST`
- **Corpo da Requisição:**
  ```json
  {
    "ranges": ["AKs", "22"],
    "board": ["Jh", "Ts", "9d"]
  }
  ```
- **Resposta:**
  ```json
  {
    "success": true,
    "equities": [0.48, 0.52]
  }
  ```

### 2. Analisar Histórico de Mãos
- **Endpoint:** `/api/analysis/hand`
- **Método:** `POST`
- **Corpo da Requisição:**
  ```json
  {
    "rawHandHistory": "Texto bruto do histórico de mãos..."
  }
  ```

## Requisitos de Sistema

Para que a API funcione corretamente, o servidor deve ter o Python instalado com a biblioteca `pokerkit`:

```bash
pip install pokerkit
```

## Estrutura do Projeto

- `app/api/analysis/`: Contém as rotas da API Next.js.
- `lib/poker_analyzer.py`: Script Python que executa a lógica pesada de poker usando PokerKit.
- `hand_history_schema.sql`: Esquema para o banco de dados Supabase para armazenar históricos de mãos.

---
Desenvolvido para estudo e aprimoramento de estratégias de poker.

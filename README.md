# Anildo Gomes - Portfolio

Modern, responsive professional portfolio for **Anildo Gomes**, highlighting career paths in **Education**, **Business Management**, and **Technology**.

## Features

- **Multi-domain Profile**: Dedicated sections for Educator, Business, and Technology career paths.
- **Bilingual Support**: Instant toggle between Portuguese (`pt`) and English (`en`).
- **Dark / Light Theme**: Theme persistence with system preference detection and smooth transitions.
- **Dynamic Dates**: Smart computation of completion status and progress for degrees and certifications.
- **Print / PDF Friendly**: Formatted CV views ready for direct print/export to PDF per domain.
- **Rich Experience Details**: Markdown-rendered descriptions and project showcases.
- **Direct Contact & Socials**: Quick links to LinkedIn, GitHub, Instagram, X (Twitter), and Email.

## Painel Administrativo

O site possui um **acesso restrito para editar e excluir conteúdo** (foto de perfil, habilidades, formação, cursos/certificados, objetivos, experiências e projetos).

- **Como acessar:** clique no ícone de **cadeado** (🔒) na barra superior, ao lado do seletor de idioma.
- **Senha inicial:** `anildo2025` — altere-a em **Dados → Alterar senha**.
- **Idiomas:** o painel edita português e inglês de forma independente (seletor `PT`/`EN`).
- **Persistência:** as alterações ficam salvas no `localStorage` do navegador (key `portfolio:content:v1`). A senha é guardada de forma hasheada (SHA-256) em `portfolio:auth:v1`.
- **Backup/migração:** em **Dados** é possível **Exportar JSON**, **Importar JSON** (leva as alterações para outro dispositivo) e **Apagar todas as alterações** (restaura o padrão definido em `translations.ts`).
- **Foto de perfil:** aceita URL ou upload de imagem (redimensionada para 700px e convertida em JPEG/base64). O botão *Remover foto* limpa o campo.

> Nota: por ser um site estático (GitHub Pages), a proteção é local do navegador — serve para uso pessoal/editorial, não como autenticação de servidor.

## Tech Stack

- **React 18** with **TypeScript**
- **Vite 6**
- **Tailwind CSS v4**
- **Motion** (Framer Motion v12)
- **Lucide Icons**
- **React Markdown**

## Development

```bash
npm install
npm run dev
```

The application will start on port `3000`.

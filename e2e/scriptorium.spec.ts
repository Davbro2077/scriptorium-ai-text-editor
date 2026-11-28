import { test, expect } from "@playwright/test";

test.describe("Scriptorium AI — E2E тестирование редакторской студии (Gemini 3.1 Flash Lite)", () => {
  test("1. Всплывающее модальное окно импорта при старте и загрузка демо-проекта / вставка файла", async ({
    page,
  }) => {
    await page.goto("/");

    // Проверяем, что при старте открыто всплывающее модальное окно импорта
    const importModal = page.getByTestId("import-modal");
    await expect(importModal).toBeVisible();

    // Проверяем бейдж модели Gemini 3.1 Flash Lite в шапке
    await expect(page.getByTestId("gemini-model-badge")).toContainText(
      "gemini-3.1-flash-lite"
    );

    // Переключаемся на вкладку «Вставить текст» и добавляем собственный файл
    await page.getByTestId("import-tab-paste").click();
    await page.getByTestId("paste-filename-input").fill("custom/test-article.md");
    await page
      .getByTestId("paste-content-textarea")
      .fill(
        "# Тестовая документация\n\nВ этом документе описсана архитиктура системы для оброботки текста.\n\n## Раздел 2. План и структура\n\nСистема преднозначена для быстрого редактирования."
      );
    await page.getByTestId("add-pasted-file-btn").click();

    await expect(page.getByTestId("staged-files-list")).toContainText(
      "custom/test-article.md"
    );

    // Подтверждаем импорт
    await page.getByTestId("confirm-import-btn").click();
    await expect(importModal).toBeHidden();

    // Проверяем, что файл появился в интерактивном дереве файлов слева
    await expect(page.getByTestId("file-tree-panel")).toContainText("test-article.md");
  });

  test("2. Диалог в чате с Gemini 3.1 Flash Lite: корректура текста, Side-by-Side Diff («Было / Стало») и ручная правка", async ({
    page,
  }) => {
    await page.goto("/");

    // Загружаем демо-проект из 3 файлов
    await page.getByTestId("load-demo-project-btn").click();
    await expect(page.getByTestId("import-modal")).toBeHidden();

    // Проверяем двухпанельный Split-View
    await expect(page.getByTestId("split-left-panel")).toBeVisible();
    await expect(page.getByTestId("split-right-panel")).toBeVisible();

    // Запускаем шаблон «Корректура и улучшение стиля» в чате
    await page.getByTestId("prompt-template-tpl_proofread_docs").click();

    // Ждём завершения обработки и появления сводки операций в чате
    await expect(page.getByTestId("message-operations-summary").first()).toBeVisible({
      timeout: 30000,
    });

    // Проверяем бейдж «Изменён» в дереве файлов
    await expect(
      page.getByTestId("file-badge-docs/architecture-gateway.md")
    ).toContainText("Изменён");

    // Проверяем режим Side-by-Side Diff (две колонки «Было» и «Стало»)
    await page.getByTestId("view-mode-diff-btn").click();
    await expect(page.getByTestId("side-by-side-diff-view")).toBeVisible();
    await expect(page.getByTestId("diff-column-before")).toBeVisible();
    await expect(page.getByTestId("diff-column-after")).toBeVisible();

    // Переключаемся в режим «Чистое превью»
    await page.getByTestId("view-mode-preview-btn").click();
    await expect(page.getByTestId("clean-preview-view")).toBeVisible();

    // Переключаемся в режим «Ручная правка» и редактируем текст перед экспортом
    await page.getByTestId("view-mode-edit-btn").click();
    const editorTextarea = page.getByTestId("manual-editor-textarea");
    await expect(editorTextarea).toBeVisible();
    await editorTextarea.fill(
      "# Обновлённая архитектура шлюза\n\nТекст вручную проверен главным редактором перед экспортом в ZIP."
    );

    // Проверяем, что изменения отобразились в чистом превью
    await page.getByTestId("view-mode-preview-btn").click();
    await expect(page.getByTestId("clean-preview-view")).toContainText(
      "Текст вручную проверен главным редактором"
    );
  });

  test("3. Составление плана по содержанию (PLAN.md), извлечение сущностей и умное разделение текста на файлы", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByTestId("load-demo-project-btn").click();

    // 1) Запускаем шаблон «Составить план и извлечь тезисы»
    await page.getByTestId("prompt-template-tpl_create_plan").click();
    await expect(page.getByTestId("message-operations-summary").first()).toBeVisible({
      timeout: 30000,
    });

    // Проверяем, что в дереве файлов появился новый файл PLAN.md с бейджем «Новый»
    await expect(page.getByTestId("file-tree-item-PLAN.md")).toBeVisible();
    await expect(page.getByTestId("file-badge-PLAN.md")).toContainText("Новый");

    // Переключаемся на вкладку «План и сущности»
    await page.getByTestId("view-mode-plan-btn").click();
    await expect(page.getByTestId("plan-and-entities-view")).toBeVisible();
    await expect(page.getByTestId("plan-and-entities-view")).toContainText(
      "План по содержанию и структура проекта"
    );

    // 2) Выбираем файл литературного произведения и просим разделить его на отдельные файлы
    await page.getByTestId("file-tree-item-literature/paper-lighthouse.md").click();
    await page
      .getByTestId("chat-input-textarea")
      .fill("Раздели этот текст на отдельные файлы по главам");
    await page.getByTestId("chat-send-btn").click();

    // Ждём завершения разделения и проверяем бейдж «Разделён на N частей»
    await expect(
      page.getByTestId("file-badge-literature/paper-lighthouse.md")
    ).toContainText("Разделён на", { timeout: 30000 });

    // Проверяем экспорт готового ZIP-архива
    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("export-zip-btn").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain(".zip");
  });
});

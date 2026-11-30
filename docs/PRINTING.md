# Printing the supplied forms

**Print record** generates a PDF from the supplied blank **Supervisory Meeting Report Form**, preserving its A4 page, logo, labels, table borders and signature boxes. Saved meeting details and signatures are placed into the original entry areas. **Print request** uses the supplied PGR absence form in the same way.

## How to print

1. Save the record or request. Printing is disabled while the current form contains unsaved edits.
2. Select **Print record** or **Print request**. The generated PDF opens in a new browser tab. If the browser blocks that tab, select **Open PDF to print** or **Download PDF** beside the print button.
3. Use the PDF viewer's print control. Select A4 paper and actual size or 100% scaling if the printer supports it. The browser's documentation-page print function is separate.

The PDF uses saved signatures only; unsigned boxes remain blank. The supervisory form has two supervisor boxes, but this application collects one assigned supervisor's signature. The second box remains blank. The chosen meeting format replaces the template's list of options. “Video call” remains “Video call”; the app does not label every video meeting as Skype.

The original templates do not include the application's status or full revision history. Check the current status in the application when assessing a returned, declined, withdrawn or amended request; the printed form alone is not a complete workflow record.

## Long entries and text coverage

The original first-page layout remains fixed. If notes exceed a box's capacity, the box refers to a continuation page containing the full entry. The application does not silently truncate the saved content. Signature names must fit the original box; an unusually long name produces a clear error rather than overlapping the form.

A bundled Noto Sans font supplies the entered text. Original template typography remains embedded in the blank PDF. If an entered character is not available in the bundled font, PDF generation stops and identifies the character so the operator can provide suitable font coverage. It does not substitute or omit characters without notice.

## Template provenance

The user supplied the blank supervisory `.doc` file, absence `.docx` file and Imperial wordmark. The blank Word forms were converted to PDF, their author metadata removed, and their pages retained as the application's print templates. The completed personal form supplied earlier is not included in the repository.

The application and documentation use the supplied wordmark, with a palette based on its dark blue (`#00548F`) and light blue (`#549DC5`). Printed forms preserve their own original logos and layout. Use of the supplied assets does not establish institutional endorsement.

The form and logo assets are not covered by the application code's MIT licence. Noto Sans is distributed under the SIL Open Font License, with its licence retained beside the font. [Noto font source](https://github.com/notofonts/noto-fonts) · [PDF generation library](https://pdf-lib.js.org/).

## Data handling

The PDF is created in browser memory using the authorised record already loaded into the page. Only blank templates and the font are fetched. No filled PDF is sent to a conversion service or stored as an additional server file. A downloaded PDF, browser print spool or paper copy exists outside the application's access controls and must follow the department's storage procedure.

[Absence requests](ABSENCE_REQUESTS.md) · [Data storage and protection](DATA_STORAGE.md) · [Project overview](../README.md)

import * as vscode from 'vscode';
import * as yaml from 'js-yaml';
import { findGoFunctionDefinition } from './goFunctionFinder';

export class OpenAPIDefinitionProvider implements vscode.DefinitionProvider {
    async provideDefinition(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken
    ): Promise<vscode.Definition | undefined> {
        console.log('[OpenAPI-Go] provideDefinition called');

        // Get the word at the current position
        const wordRange = document.getWordRangeAtPosition(position);
        if (!wordRange) {
            console.log('[OpenAPI-Go] No word range found at position');
            return undefined;
        }

        const word = document.getText(wordRange);
        console.log('[OpenAPI-Go] Word at position:', word);

        // Get the line text to check if this is an operationId
        const lineText = document.lineAt(position.line).text;
        console.log('[OpenAPI-Go] Line text:', lineText);

        // Check if this line contains operationId
        // Support both YAML (operationId: funcName) and JSON ("operationId": "funcName")
        const operationIdPattern = /operationId\s*:\s*(\w+)|"operationId"\s*:\s*"(\w+)"/;
        const match = lineText.match(operationIdPattern);

        if (!match) {
            console.log('[OpenAPI-Go] No operationId found on this line');
            return undefined;
        }

        // Extract the operation ID value
        const operationId = match[1] || match[2];
        console.log('[OpenAPI-Go] Found operationId:', operationId);

        // Check if the cursor is on the operationId value
        if (word !== operationId) {
            console.log('[OpenAPI-Go] Cursor not on operationId value (cursor on:', word, ')');
            return undefined;
        }

        console.log('[OpenAPI-Go] Searching for Go function:', operationId);

        // Search for the Go function definition
        const location = await findGoFunctionDefinition(operationId);

        if (location) {
            console.log('[OpenAPI-Go] Found definition at:', location.uri.fsPath);
        } else {
            console.log('[OpenAPI-Go] No definition found for:', operationId);
        }

        return location;
    }
}

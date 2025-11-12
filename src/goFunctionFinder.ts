import * as vscode from 'vscode';

/**
 * Generates name variations to handle different naming conventions
 * e.g., getWorkflowStatus -> [getWorkflowStatus, GetWorkflowStatus]
 */
function getNameVariations(name: string): string[] {
    const variations: string[] = [];

    // Always try the exact name first
    variations.push(name);

    // Try PascalCase (capitalize first letter) - common in Go
    if (name.length > 0 && name[0] === name[0].toLowerCase()) {
        const pascalCase = name.charAt(0).toUpperCase() + name.slice(1);
        variations.push(pascalCase);
    }

    // Try camelCase (lowercase first letter) - in case OpenAPI uses PascalCase
    if (name.length > 0 && name[0] === name[0].toUpperCase()) {
        const camelCase = name.charAt(0).toLowerCase() + name.slice(1);
        variations.push(camelCase);
    }

    return variations;
}

/**
 * Searches for a Go function definition by name across the workspace
 * @param functionName The name of the function to find
 * @returns The location of the function definition, or undefined if not found
 */
export async function findGoFunctionDefinition(
    functionName: string
): Promise<vscode.Location | undefined> {
    const config = vscode.workspace.getConfiguration('openapi-go-definitions');
    const goSourcePaths = config.get<string[]>('goSourcePaths', ['**/*.go']);

    console.log('[OpenAPI-Go] Searching for function:', functionName);
    console.log('[OpenAPI-Go] Search patterns:', goSourcePaths);

    // Generate name variations to try (camelCase -> PascalCase conversion)
    const nameVariations = getNameVariations(functionName);
    console.log('[OpenAPI-Go] Name variations to try:', nameVariations);

    // Search through each configured pattern
    for (const pattern of goSourcePaths) {
        // Find all Go files matching the pattern
        const goFiles = await vscode.workspace.findFiles(pattern, '**/vendor/**');
        console.log(`[OpenAPI-Go] Found ${goFiles.length} Go files matching pattern: ${pattern}`);

        for (const fileUri of goFiles) {
            // Try each name variation
            for (const name of nameVariations) {
                const location = await searchFileForFunction(fileUri, name);
                if (location) {
                    console.log(`[OpenAPI-Go] Found match with name: ${name}`);
                    return location;
                }
            }
        }
    }

    console.log('[OpenAPI-Go] Function not found in any Go files');
    return undefined;
}

/**
 * Searches a single Go file for a function definition
 * @param fileUri The URI of the file to search
 * @param functionName The name of the function to find
 * @returns The location of the function definition, or undefined if not found
 */
async function searchFileForFunction(
    fileUri: vscode.Uri,
    functionName: string
): Promise<vscode.Location | undefined> {
    try {
        const document = await vscode.workspace.openTextDocument(fileUri);
        const text = document.getText();

        // Regular expression to match Go function definitions
        // Matches: func functionName(...) or func (receiver) functionName(...)
        const functionPattern = new RegExp(
            `^func\\s+(?:\\([^)]+\\)\\s+)?${escapeRegExp(functionName)}\\s*\\(`,
            'gm'
        );

        let match;
        while ((match = functionPattern.exec(text)) !== null) {
            const position = document.positionAt(match.index);
            const range = new vscode.Range(position, position);
            return new vscode.Location(fileUri, range);
        }
    } catch (error) {
        console.error(`Error searching file ${fileUri.fsPath}:`, error);
    }

    return undefined;
}

/**
 * Escapes special regex characters in a string
 */
function escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

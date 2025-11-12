import * as vscode from 'vscode';
import { OpenAPIDefinitionProvider } from './definitionProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('OpenAPI Go Definitions extension is now active');

    // Register the definition provider for YAML and JSON files
    const yamlProvider = vscode.languages.registerDefinitionProvider(
        { scheme: 'file', language: 'yaml' },
        new OpenAPIDefinitionProvider()
    );

    const jsonProvider = vscode.languages.registerDefinitionProvider(
        { scheme: 'file', language: 'json' },
        new OpenAPIDefinitionProvider()
    );

    context.subscriptions.push(yamlProvider, jsonProvider);
}

export function deactivate() {}

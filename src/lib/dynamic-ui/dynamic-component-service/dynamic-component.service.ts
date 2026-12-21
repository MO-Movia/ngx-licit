/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
  inject,
  Injectable,
  reflectComponentType,
  type ComponentRef,
  type Type,
} from '@angular/core';

/**
 * Service for rendering an Angular component dynamically into a host element.
 */
@Injectable({
  providedIn: 'root',
})
export class DynamicComponentService {
  private readonly appRef = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  /** Declared input names (prop + template aliases) per component type. */
  private readonly declaredInputsCache = new Map<
    Type<unknown>,
    ReadonlySet<string>
  >();

  createComponent<T>(
    component: Type<T>,
    hostElement: Element,
    data: Record<string, unknown> = {}
  ): ComponentRef<T> {
    const ref = createComponent(component, {
      environmentInjector: this.environmentInjector,
      hostElement,
    });
    this.setInputs(ref, data);

    this.appRef.attachView(ref.hostView);
    ref.onDestroy(() => this.appRef.detachView(ref.hostView));
    return ref;
  }

  /**
   * Push values onto a dynamically created component's inputs, dropping any
   * key the component does not declare. `setInput` logs an NG0303 dev-mode
   * warning for undeclared keys, and callers forward loose payloads (e.g.
   * the legacy `{editorState, editorView, actionNode}` update props) that
   * mix real inputs with context the component does not consume.
   * @param ref - The component ref returned by {@link createComponent}.
   * @param data - Input values keyed by prop or template alias.
   */
  setInputs<T>(
    ref: ComponentRef<T>,
    data: Record<string, unknown> = {}
  ): void {
    const declared = this.declaredInputs(ref.componentType);
    Object.entries(data).forEach(([key, value]) => {
      if (declared.has(key)) {
        ref.setInput(key, value);
      }
    });
  }

  /**
   * Resolve the set of input names a component declares — both the property
   * name and the public template alias, since `setInput` accepts either.
   * @param component - The component class to inspect.
   * @returns The declared input names, cached per type.
   */
  private declaredInputs(component: Type<unknown>): ReadonlySet<string> {
    let names = this.declaredInputsCache.get(component);
    if (!names) {
      const mirror = reflectComponentType(component);
      names = new Set(
        (mirror?.inputs ?? []).flatMap((input) => [
          input.propName,
          input.templateName,
        ])
      );
      this.declaredInputsCache.set(component, names);
    }
    return names;
  }
}

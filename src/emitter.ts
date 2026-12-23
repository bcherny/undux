import { Observable as ObservableType } from 'rxjs'
import { Observable, Observer } from 'rxjs-observable'

export type ALL = '__ALL__'
const ALL: ALL = '__ALL__'

interface State<Messages extends object> {
  callChain: Set<keyof Messages | ALL>
  observers: Map<keyof Messages | ALL, Set<Observer<any>>>
}

const CYCLE_ERROR_MESSAGE =
  '[undux] Error: Cyclical dependency detected. ' +
  'This may cause a stack overflow unless you fix it. \n' +
  'The culprit is the following sequence of .set calls, ' +
  'called from one or more of your Undux Effects: '

export class Emitter<Messages extends object> {
  private state: State<Messages> = {
    callChain: new Set(),
    observers: new Map(),
  }

  constructor(private isDevMode = false) {}

  /**
   * Emit an event (silently fails if no listeners are hooked up yet)
   */
  emit<K extends keyof Messages>(key: K, value: Messages[K]): this {
    if (this.isDevMode) {
      if (this.state.callChain.has(key)) {
        console.error(
          CYCLE_ERROR_MESSAGE +
            Array.from(this.state.callChain).concat(key).join(' -> '),
        )
        return this
      } else {
        this.state.callChain.add(key)
      }
    }
    if (this.hasChannel(key)) {
      this.emitOnChannel(key, value)
    }
    if (this.hasChannel(ALL)) {
      this.emitOnChannel(ALL, value)
    }
    if (this.isDevMode) this.state.callChain.clear()
    return this
  }

  /**
   * Subscribe to an event
   */
  on<K extends keyof Messages>(key: K): ObservableType<Messages[K]> {
    return this.createChannel(key) as any
  }

  /**
   * Subscribe to all events
   */
  all(): ObservableType<Messages[keyof Messages]> {
    return this.createChannel(ALL) as any
  }

  /// private

  private createChannel<K extends keyof Messages>(key: K | ALL) {
    return new Observable<Messages[K]>((observer) => {
      let observers = this.state.observers.get(key)
      if (!observers) {
        observers = new Set()
        this.state.observers.set(key, observers)
      }
      observers.add(observer)
      return () => this.removeObserver(key, observer)
    })
  }

  private removeObserver<K extends keyof Messages>(
    key: K | ALL,
    observer: Observer<Messages[K]>,
  ) {
    const observers = this.state.observers.get(key)
    if (!observers) {
      return
    }
    observers.delete(observer)
    if (!observers.size) {
      this.state.observers.delete(key)
    }
  }

  private emitOnChannel<K extends keyof Messages>(
    key: K | ALL,
    value: Messages[K],
  ) {
    // Copy, so that observers added while emitting wait for the next value
    Array.from(this.state.observers.get(key)!).forEach((_) => _.next(value))
  }

  private hasChannel<K extends keyof Messages>(key: K | ALL): boolean {
    return this.state.observers.has(key)
  }
}

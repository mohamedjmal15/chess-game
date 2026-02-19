import { Injectable, OnDestroy } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { AuthService } from './auth.service';
import { BehaviorSubject, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class WebSocketService implements OnDestroy {
    private client: Client | null = null;
    private subscriptions: Map<string, StompSubscription> = new Map();

    connected$ = new BehaviorSubject<boolean>(false);

    constructor(private authService: AuthService) { }

    connect(): void {
        if (this.client?.connected) return;

        const username = this.authService.username;
        if (!username) return;

        this.client = new Client({
            webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
            connectHeaders: {
                username: username
            },
            debug: (str) => {
                // console.log('STOMP: ' + str);
            },
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
        });

        this.client.onConnect = () => {
            this.connected$.next(true);
        };

        this.client.onDisconnect = () => {
            this.connected$.next(false);
        };

        this.client.onStompError = (frame) => {
            console.error('STOMP error', frame);
        };

        this.client.activate();
    }

    disconnect(): void {
        this.subscriptions.forEach(sub => sub.unsubscribe());
        this.subscriptions.clear();
        if (this.client) {
            this.client.deactivate();
            this.client = null;
        }
        this.connected$.next(false);
    }

    subscribe(destination: string): Subject<any> {
        const subject = new Subject<any>();

        const doSubscribe = () => {
            if (this.client?.connected) {
                const sub = this.client.subscribe(destination, (message: IMessage) => {
                    subject.next(JSON.parse(message.body));
                });
                this.subscriptions.set(destination, sub);
            }
        };

        if (this.client?.connected) {
            doSubscribe();
        } else {
            // Wait for connection
            const connSub = this.connected$.subscribe(connected => {
                if (connected) {
                    doSubscribe();
                    connSub.unsubscribe();
                }
            });
        }

        return subject;
    }

    send(destination: string, body: any): void {
        if (this.client?.connected) {
            this.client.publish({
                destination,
                body: JSON.stringify(body),
                headers: {
                    username: this.authService.username || ''
                }
            });
        }
    }

    unsubscribe(destination: string): void {
        const sub = this.subscriptions.get(destination);
        if (sub) {
            sub.unsubscribe();
            this.subscriptions.delete(destination);
        }
    }

    ngOnDestroy(): void {
        this.disconnect();
    }
}

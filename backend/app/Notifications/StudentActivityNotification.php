<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class StudentActivityNotification extends Notification
{
    public function __construct(
        private readonly string $kind,
        private readonly string $title,
        private readonly string $message,
        private readonly string $link,
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /** @return array{kind: string, title: string, message: string, link: string} */
    public function toDatabase(object $notifiable): array
    {
        return [
            'kind' => $this->kind,
            'title' => $this->title,
            'message' => $this->message,
            'link' => $this->link,
        ];
    }
}

<?php

declare(strict_types=1);

$action = $_GET['action'] ?? '';
$path = $_GET['path'] ?? '';

$folders = [
    [
        'name' => 'agdgdskg ds gůsdg',
        'path' => 'a',
        'folders' => [
            0 => [
                'name' => 'aa',
                'path' => 'a/aa',
                'folders' => [
                    0 =>
                        [
                            'name' => 'aaa',
                            'path' => 'a/aa/aaa',
                            'folders' => [
                                0 =>
                                    [
                                        'name' => 'aaaa',
                                        'path' => 'a/aa/aaa/aaaa',
                                    ],
                            ]
                        ],
                ],
            ],
            1 => [
                'name' => 'ab',
                'path' => 'a/ab',
            ],
        ],
    ],
    [
        'name' => 'folder',
        'path' => 'folder',
    ],
];

$files = [
    [
        'name' => 'image.jpg',
        'type' => 'file',
        'size' => 12345678,
        'modified' => '2020-12-24T18:43:52+00:00',
        'dimension' => [222, 333],
        'thumbnail' => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD//gA+Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2OTApLCBkZWZhdWx0IHF1YWxpdHkK/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8AAEQgAEgBkAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8A8Aqa3t3nkCqpNdF/wjLWkhW7G3acZyBk+2cZrsfCXhyO+u44bazaeTIwWG0Dn1P+FZQqe0fLAuslQjzVH8jL8E+HptR1ywljtsJDcJ5jK4G0Dkkg+1RePfIufE95eWl1kzuXG7jAGMV6nrMaeHLBfDugBJNQnbddXIKgW8ZOSCfUjjHpmuK1DwfZapqlyI28qKSUmLkqUGeByOmK9Hl9zkj6nhuuo1Oeo99DzZEkin8yRSSOc1b00yNdGZ7xILWM5YbwHPykjA788fj6V1OueErbRZLe3/tiFrm5UbINp+Xtk+gPPNYOsaEumWInnJMudp8sYB964KkVsexRrtpW2Nacw6/LBDbu28gDkYyelX9X8MTaJaBZLcqS24OepGOK5/RNRk03ZLbhSVIcPjJH51s698QNS12WP7SF2Ku3j26ZrzJUKilaGyPWWIi9ZdTnLh8/Ljj0xU8MEUVqHZvncnj2qC7d28udVJVuR7Y61A97u3RGRT0PHrjpn8a9HDxVtTysZKV/dH3ATaSuPQ1izkbzirspeVgqjrwAKp3CgNz1rWT1sTTi+W7IKKKKCz6R8RwRcnykyWbPyjn5jWzparZ+DNUmtQIJVgYq8Q2sPoRRRTy1e7935nLmrftl6P8AI8AgmkOpmcyP5xfJk3HcTnrmu0vLicCRhNIG8knO45ztooruj8MjwsUl7WH9djgdCnmudVnmnleWUREh3Ys2dyjOTWhfSSMlqjOxXLnBPHU0UV5r3PpnsijBxqMwHAy3FV70YmOOKKKjqbfZOi0qNH8JX7MisysMEjJHBrjZev40UVGH+OfqXifgh6E1r/rG/wB2qtz/AKw0UV0dWYfZRBRRRTJP/9k=',
        'url' => 'https://example.org/image.jpg'
    ],
    [
        'name' => 'folder',
        'type' => 'dir',
        'size' => null,
        'modified' => '2020-03-26T18:43:12+00:00',
        'dimension' => null,
        'thumbnail' => null,
        'url' => 'https://examaple.org/folder/'
    ],
    [
        'name' => 'document.pdf',
        'type' => 'file',
        'size' => 456456456,
        'modified' => '2020-03-26T18:43:12+00:00',
        'dimension' => null,
        'thumbnail' => null,
        'url' => 'https://example.org/document.pdf'
    ],
];


$storages = [
    [
        'name' => 'local',
        'read_only' => false,
        'folders' => $folders,
    ],
    [
        'name' => 'ftp',
        'read_only' => false,
        'folders' => $folders,
    ],
    [
        'name' => 'dropbox',
        'read_only' => false,
        'folders' => [],
    ],
];

$result = new stdClass();

if ($action === 'storages') {
    $result->storages = $storages;
}
if ($action === 'files') {
    $result->files = $files;
}
if ($action === 'mkdir') {
    $newFolder = [
        'name' => $_POST['folder'],
        'type' => 'dir',
        'size' => null,
        'modified' => date('c'),
        'dimension' => null,
        'thumbnail' => null,
        'url' => 'https://examaple.org/'. $_POST['folder'] . '/'
    ];
    $result->files = $files;
    $result->files[] = $newFolder;
    $folders[] = $newFolder;
    $result->storage = [
            'name' => 'local',
            'read_only' => false,
            'folders' => $folders
        ];
}

if ($action === 'delete') {
    $result->files = array_splice($files, 1);
}
if ($action === 'upload') {
//    http_response_code(500);
//    die('some upload error');

}

header("Access-Control-Allow-Origin: *");
header('Content-type: application/json; charset=utf-8');
echo json_encode($result);

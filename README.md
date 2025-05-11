Свой язык программирования под названием **Woowava** (Вуувава)

По сути является скином ассемблера NASM

Пример:
```
|org 0x7C00|

/* comment */
<start>
	/* копр */
	charA();
	start();
<end>

function start(){
	/*прив)))*/
	charB();
	start();
}

function charA(){
	|mov ah, 0x0E|
	|mov al, 'A'|
	|int 0x10|
}

function charB(){
	|mov ah, 0x0E|
	|mov al, 'B'|
	|int 0x10|
}

<end>

|times 510-($-$$) db 0|
|dw 0XAA55|
```

конвертирует в:
```
; Converted from Woowava-to-nasm 0.0.0
org 0x7C00

; comment
__start__:
	; копр
	call charA
	call start
	jmp __end__

start:
	; прив)))
	call charB
	call start
ret

charA:
	mov ah, 0x0E
	mov al, 'A'
	int 0x10
ret

charB:
	mov ah, 0x0E
	mov al, 'B'
	int 0x10
ret

__end__:

times 510-($-$$) db 0
dw 0XAA55
```

Анализатор и конвертер написаны на JavaScript (NodeJS)

Расширения файлов:

* ``.wwv`` - Файл с скриптом Woowava
* ``.wwva`` - Файл с анализом скрипта Woowava (Используется для конвертации, содержит информацию об скрипте)
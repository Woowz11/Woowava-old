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
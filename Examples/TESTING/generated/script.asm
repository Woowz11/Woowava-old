; Analyzed from Woowava-Analyze 0.0.0 | Converted from Woowava-to-nasm 0.0.0
org 0x7C00

__start__:
	call start
	jmp __end__

%include "woowava.asm"

start:
	mov al, 5
	add al, 10
	inc al
	call base_print_char
	
	mov al, 'w'
	call base_print_char
	mov al, 'o'
	call base_print_char
	mov al, 'o'
	call base_print_char
	mov al, 'w'
	call base_print_char
	mov al, 'z'
	call base_print_char
	mov al, '1'
	call base_print_char
	mov al, '1'
	call base_print_char
	mov al, ' '
	call base_print_char
	; start();
	ret

__end__:

times 510-($-$$) db 0
dw 0XAA55
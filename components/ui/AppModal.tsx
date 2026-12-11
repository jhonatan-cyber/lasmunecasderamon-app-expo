import React, { useEffect } from 'react';
import {
    KeyboardAvoidingView,
    Modal,
    Platform,
    View,
    type ModalProps,
} from 'react-native';
import { NotificationBanner } from '@/components/ui/NotificationBanner';
import { setModalLayerOpen } from '@/utils/modalLayer';

export type AppModalProps = ModalProps & {

avoidKeyboard?: boolean;
};

export function AppModal({ children, onRequestClose, avoidKeyboard = true, visible, ...rest }: AppModalProps) {
    useEffect(() => {
        if (!visible) return;
        setModalLayerOpen(true);
        return () => setModalLayerOpen(false);
    }, [visible]);

    return (
        <Modal
            visible={visible}
            onRequestClose={onRequestClose ?? (() => { })}
            {...rest}
        >

<KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                enabled={avoidKeyboard}
            >
                <View style={{ flex: 1 }} accessibilityViewIsModal>
                    {children}
                </View>
            </KeyboardAvoidingView>

            <NotificationBanner layer="modal" />
        </Modal>
    );
}
